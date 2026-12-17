# HTTP endpoints for workspace-scoped conversations and grounded RAG chat.

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from app.api.dependencies import DbSession, get_current_user
from app.database.models import Conversation, Message, MessageSource, User, Workspace
from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
    ConversationResponse,
    MessageResponse,
    SourceResponse,
)
from app.services.embedding_service import EmbeddingNotConfigured
from app.services.rag_pipeline import answer_question

router = APIRouter(prefix="/api/workspaces", tags=["chat"])


def find_workspace(workspace_id: uuid.UUID, user: User, db: DbSession) -> Workspace:
    # Verify that the workspace belongs to the authenticated user.
    workspace = db.scalar(
        select(Workspace).where(Workspace.id == workspace_id, Workspace.user_id == user.id)
    )
    if workspace is None:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return workspace


def find_conversation(conversation_id: uuid.UUID, workspace_id: uuid.UUID, user: User, db: DbSession) -> Conversation:
    # Verify conversation ownership and workspace membership together.
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.workspace_id == workspace_id,
            Conversation.user_id == user.id,
        )
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.post("/{workspace_id}/chat", response_model=ChatResponse)
def chat(
    workspace_id: uuid.UUID,
    payload: ChatRequest,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> ChatResponse:
    # Persist the question, retrieve workspace context, and persist the grounded answer.
    find_workspace(workspace_id, current_user, db)
    conversation = (
        find_conversation(payload.conversation_id, workspace_id, current_user, db)
        if payload.conversation_id
        else Conversation(user_id=current_user.id, workspace_id=workspace_id, title=payload.question[:160])
    )
    if conversation.id is None:
        db.add(conversation)
        db.flush()
    user_message = Message(
        conversation_id=conversation.id,
        user_id=current_user.id,
        role="user",
        content=payload.question,
    )
    db.add(user_message)
    db.commit()
    db.refresh(user_message)
    try:
        answer, hits = answer_question(payload.question, current_user.id, workspace_id)
    except EmbeddingNotConfigured as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"RAG answer unavailable: {type(error).__name__}")
    assistant_message = Message(
        conversation_id=conversation.id,
        user_id=current_user.id,
        role="assistant",
        content=answer,
    )
    db.add(assistant_message)
    db.flush()
    sources = []
    for hit in hits:
        source = MessageSource(
            message_id=assistant_message.id,
            document_id=uuid.UUID(hit["document_id"]),
            document_name=hit["document_name"],
            page_number=hit["page_number"],
            chunk_index=hit["chunk_index"],
            score=hit["score"],
        )
        db.add(source)
        sources.append(SourceResponse.model_validate(source, from_attributes=True))
    db.commit()
    db.refresh(assistant_message)
    return ChatResponse(
        conversation_id=conversation.id,
        user_message_id=user_message.id,
        assistant_message_id=assistant_message.id,
        answer=answer,
        sources=sources,
    )


@router.get("/{workspace_id}/conversations", response_model=list[ConversationResponse])
def list_conversations(
    workspace_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> list[Conversation]:
    # Return only conversations belonging to the current user and workspace.
    find_workspace(workspace_id, current_user, db)
    return list(
        db.scalars(
            select(Conversation)
            .where(Conversation.workspace_id == workspace_id, Conversation.user_id == current_user.id)
            .order_by(Conversation.updated_at.desc())
        )
    )


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageResponse])
def list_messages(
    conversation_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> list[MessageResponse]:
    # Return a conversation history only to its owner.
    find_conversation_by_id = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    if find_conversation_by_id is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    messages = list(
        db.scalars(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.created_at))
    )
    response = []
    for message in messages:
        source_rows = list(db.scalars(select(MessageSource).where(MessageSource.message_id == message.id)))
        response.append(
            MessageResponse(
                id=message.id,
                role=message.role,
                content=message.content,
                created_at=message.created_at,
                sources=[SourceResponse.model_validate(source, from_attributes=True) for source in source_rows],
            )
        )
    return response


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> None:
    # Delete a conversation and its related messages and citations.
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conversation)
    db.commit()
