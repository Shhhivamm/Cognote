# Validated request and response schemas for document management.

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DocumentResponse(BaseModel):
    # Document metadata returned in workspace lists and upload responses.
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    original_filename: str
    mime_type: str
    size_bytes: int
    status: str
    error_message: str | None
    page_count: int
    chunk_count: int
    embedding_status: str
    embedding_error: str | None
    vector_status: str
    vector_error: str | None
    created_at: datetime
    updated_at: datetime


class DocumentPageResponse(BaseModel):
    # Extracted text for one page returned by the document detail endpoint.
    model_config = ConfigDict(from_attributes=True)

    page_number: int
    text: str


class DocumentChunkResponse(BaseModel):
    # Retrieval chunk metadata and text for inspection before Qdrant indexing.
    model_config = ConfigDict(from_attributes=True)

    page_number: int
    chunk_index: int
    text: str
    token_count: int
    embedding: list[float] | None


class DocumentDetailResponse(DocumentResponse):
    # Full document metadata, extracted pages, and generated chunk embeddings.
    pages: list[DocumentPageResponse]
    chunks: list[DocumentChunkResponse]
