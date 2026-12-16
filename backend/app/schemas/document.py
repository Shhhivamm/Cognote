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
    created_at: datetime
    updated_at: datetime


class DocumentPageResponse(BaseModel):
    # Extracted text for one page returned by the document detail endpoint.
    model_config = ConfigDict(from_attributes=True)

    page_number: int
    text: str


class DocumentDetailResponse(DocumentResponse):
    # Full document metadata and extracted pages.
    pages: list[DocumentPageResponse]
