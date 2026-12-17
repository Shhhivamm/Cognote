# HTTP endpoints for user-owned study workspace CRUD operations.

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from app.api.dependencies import DbSession, get_current_user
from app.core.config import get_settings
from app.database.models import Conversation, Document, DocumentChunk, DocumentPage, Message, MessageSource, User, Workspace
from app.schemas.workspace import WorkspaceCreate, WorkspaceResponse, WorkspaceUpdate
from app.services.vector_store import vector_store

router = APIRouter(prefix="/api/workspaces", tags=["workspaces"])
settings = get_settings()


def find_owned_workspace(workspace_id: uuid.UUID, user: User, db: DbSession) -> Workspace:
    # Always scope workspace lookups to the authenticated owner.
    workspace = db.scalar(
        select(Workspace).where(
            Workspace.id == workspace_id,
            Workspace.user_id == user.id,
        )
    )
    if workspace is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    return workspace


@router.post("", response_model=WorkspaceResponse, status_code=status.HTTP_201_CREATED)
def create_workspace(
    payload: WorkspaceCreate,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> Workspace:
    # Create the workspace under the authenticated user's ID.
    workspace = Workspace(user_id=current_user.id, **payload.model_dump())
    db.add(workspace)
    db.commit()
    db.refresh(workspace)
    return workspace


@router.get("", response_model=list[WorkspaceResponse])
def list_workspaces(
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> list[Workspace]:
    # Return only workspaces owned by the authenticated user.
    return list(
        db.scalars(
            select(Workspace)
            .where(Workspace.user_id == current_user.id)
            .order_by(Workspace.created_at.desc())
        )
    )


@router.get("/{workspace_id}", response_model=WorkspaceResponse)
def get_workspace(
    workspace_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> Workspace:
    # Retrieve one workspace only after checking ownership.
    return find_owned_workspace(workspace_id, current_user, db)


@router.put("/{workspace_id}", response_model=WorkspaceResponse)
def update_workspace(
    workspace_id: uuid.UUID,
    payload: WorkspaceUpdate,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> Workspace:
    # Update only fields provided by the authenticated owner.
    workspace = find_owned_workspace(workspace_id, current_user, db)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(workspace, field, value)
    db.commit()
    db.refresh(workspace)
    return workspace


@router.delete("/{workspace_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workspace(
    workspace_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> None:
    # Delete the workspace and all owned data, files, and vectors.
    workspace = find_owned_workspace(workspace_id, current_user, db)
    documents = list(db.scalars(select(Document).where(Document.workspace_id == workspace.id)))
    conversations = list(db.scalars(select(Conversation).where(Conversation.workspace_id == workspace.id)))
    try:
        for document in documents:
            vector_store.delete_document(document.id)
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Workspace vector cleanup failed: {type(error).__name__}")
    for conversation in conversations:
        messages = list(db.scalars(select(Message).where(Message.conversation_id == conversation.id)))
        for message in messages:
            for source in db.scalars(select(MessageSource).where(MessageSource.message_id == message.id)):
                db.delete(source)
            db.delete(message)
        db.delete(conversation)
    for document in documents:
        for page in db.scalars(select(DocumentPage).where(DocumentPage.document_id == document.id)):
            db.delete(page)
        for chunk in db.scalars(select(DocumentChunk).where(DocumentChunk.document_id == document.id)):
            db.delete(chunk)
        stored_path = Path(settings.upload_directory) / str(current_user.id) / str(document.workspace_id) / document.stored_filename
        if stored_path.exists():
            stored_path.unlink()
        db.delete(document)
    db.delete(workspace)
    db.commit()
