# HTTP endpoints for workspace-scoped document upload and text extraction.

import hashlib
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.dependencies import DbSession, get_current_user
from app.core.config import get_settings
from app.database.models import Document, DocumentChunk, DocumentPage, User, Workspace
from app.schemas.document import DocumentDetailResponse, DocumentResponse
from app.services.chunker import chunk_text
from app.services.document_loader import extract_pages, validate_upload
from app.services.embedding_service import EmbeddingNotConfigured, embed_texts
from app.services.text_cleaner import clean_text
from app.services.vector_store import vector_store

router = APIRouter(tags=["documents"])
settings = get_settings()


def find_owned_workspace(workspace_id: uuid.UUID, user: User, db: DbSession) -> Workspace:
    # Scope every document operation to a workspace owned by the current user.
    workspace = db.scalar(
        select(Workspace).where(Workspace.id == workspace_id, Workspace.user_id == user.id)
    )
    if workspace is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    return workspace


def find_owned_document(document_id: uuid.UUID, user: User, db: DbSession) -> Document:
    # Scope document lookup through the authenticated user's ownership fields.
    document = db.scalar(
        select(Document).where(Document.id == document_id, Document.user_id == user.id)
    )
    if document is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return document


@router.post(
    "/api/workspaces/{workspace_id}/documents",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    workspace_id: uuid.UUID,
    db: DbSession,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> Document:
    # Validate workspace ownership before accepting or storing the upload.
    find_owned_workspace(workspace_id, current_user, db)
    file_bytes = await file.read()
    extension = validate_upload(file, len(file_bytes), settings.max_upload_size_mb)
    file_hash = hashlib.sha256(file_bytes).hexdigest()
    duplicate = db.scalar(
        select(Document).where(Document.workspace_id == workspace_id, Document.sha256 == file_hash)
    )
    if duplicate is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This document is already uploaded")

    stored_filename = f"{uuid.uuid4()}{extension}"
    upload_directory = Path(settings.upload_directory) / str(current_user.id) / str(workspace_id)
    upload_directory.mkdir(parents=True, exist_ok=True)
    stored_path = upload_directory / stored_filename
    stored_path.write_bytes(file_bytes)

    document = Document(
        user_id=current_user.id,
        workspace_id=workspace_id,
        original_filename=Path(file.filename or stored_filename).name,
        stored_filename=stored_filename,
        mime_type=file.content_type or "application/octet-stream",
        size_bytes=len(file_bytes),
        sha256=file_hash,
        status="processing",
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    try:
        # Extract and clean text before creating retrieval-sized chunks.
        page_texts = [clean_text(page) for page in extract_pages(document.original_filename, file_bytes, extension)]
        for page_number, page_text in enumerate(page_texts, start=1):
            if page_text:
                db.add(DocumentPage(document_id=document.id, page_number=page_number, text=page_text))
        chunks = []
        for page_number, page_text in enumerate(page_texts, start=1):
            for chunk in chunk_text(page_text, settings.chunk_size_tokens, settings.chunk_overlap_tokens):
                chunks.append(
                    DocumentChunk(
                        document_id=document.id,
                        user_id=current_user.id,
                        workspace_id=workspace_id,
                        page_number=page_number,
                        chunk_index=len(chunks),
                        text=chunk.text,
                        token_count=chunk.token_count,
                    )
                )
        db.add_all(chunks)
        db.flush()
        document.page_count = len(page_texts)
        document.chunk_count = len(chunks)
        try:
            embeddings = embed_texts([chunk.text for chunk in chunks])
            for chunk, embedding in zip(chunks, embeddings):
                chunk.embedding = embedding
            document.embedding_status = "embedded"
            document.embedding_error = None
        except EmbeddingNotConfigured as error:
            # Keep chunks available for embedding after GEMINI_API_KEY is configured.
            document.embedding_status = "pending"
            document.embedding_error = str(error)
        except Exception as error:
            # Never report successful embeddings when the provider call failed.
            document.embedding_status = "failed"
            document.embedding_error = str(error)[:1000]
        if document.embedding_status == "embedded":
            try:
                vector_store.upsert_chunks(chunks, document.original_filename)
                document.vector_status = "indexed"
                document.vector_error = None
            except Exception as error:
                document.vector_status = "failed"
                document.vector_error = str(error)[:1000]
        else:
            document.vector_status = "pending"
        document.status = "extracted"
        db.commit()
        db.refresh(document)
    except Exception as error:
        # Preserve the failed record and expose a safe, actionable error to the user.
        document.status = "failed"
        document.error_message = str(error)[:1000]
        db.commit()
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=document.error_message)
    return document


@router.get("/api/workspaces/{workspace_id}/documents", response_model=list[DocumentResponse])
def list_documents(
    workspace_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> list[Document]:
    # List only documents in a workspace owned by the current user.
    find_owned_workspace(workspace_id, current_user, db)
    return list(
        db.scalars(
            select(Document)
            .where(Document.workspace_id == workspace_id, Document.user_id == current_user.id)
            .order_by(Document.created_at.desc())
        )
    )


@router.get("/api/documents/{document_id}", response_model=DocumentDetailResponse)
def get_document(
    document_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> DocumentDetailResponse:
    # Return extracted pages only for a document owned by the current user.
    document = find_owned_document(document_id, current_user, db)
    pages = list(
        db.scalars(
            select(DocumentPage)
            .where(DocumentPage.document_id == document.id)
            .order_by(DocumentPage.page_number)
        )
    )
    chunks = list(
        db.scalars(
            select(DocumentChunk)
            .where(DocumentChunk.document_id == document.id)
            .order_by(DocumentChunk.chunk_index)
        )
    )
    document_data = DocumentResponse.model_validate(document).model_dump()
    return DocumentDetailResponse(**document_data, pages=pages, chunks=chunks)


@router.post("/api/documents/{document_id}/index", response_model=DocumentResponse)
def index_document(
    document_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> Document:
    # Generate missing embeddings and upsert an existing document into Qdrant.
    document = find_owned_document(document_id, current_user, db)
    chunks = list(
        db.scalars(
            select(DocumentChunk)
            .where(DocumentChunk.document_id == document.id)
            .order_by(DocumentChunk.chunk_index)
        )
    )
    if not chunks:
        raise HTTPException(status_code=422, detail="Document has no extracted chunks")
    try:
        if any(not chunk.embedding for chunk in chunks):
            embeddings = embed_texts([chunk.text for chunk in chunks])
            for chunk, embedding in zip(chunks, embeddings):
                chunk.embedding = embedding
            document.embedding_status = "embedded"
            document.embedding_error = None
        vector_store.upsert_chunks(chunks, document.original_filename)
        document.vector_status = "indexed"
        document.vector_error = None
        db.commit()
        db.refresh(document)
        return document
    except EmbeddingNotConfigured as error:
        document.embedding_status = "pending"
        document.embedding_error = str(error)
        db.commit()
        raise HTTPException(status_code=503, detail=str(error))
    except Exception as error:
        document.vector_status = "failed"
        document.vector_error = str(error)[:1000]
        db.commit()
        raise HTTPException(status_code=503, detail=f"Document indexing failed: {type(error).__name__}")


@router.delete("/api/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: uuid.UUID,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> None:
    # Delete the database record and its securely stored original file.
    document = find_owned_document(document_id, current_user, db)
    try:
        vector_store.delete_document(document.id)
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Vector deletion failed: {type(error).__name__}")
    stored_path = Path(settings.upload_directory) / str(current_user.id) / str(document.workspace_id) / document.stored_filename
    db.delete(document)
    db.commit()
    if stored_path.exists():
        stored_path.unlink()
