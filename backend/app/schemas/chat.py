# Validated request and response schemas for RAG chat.

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    # Student question and optional existing conversation ID.
    question: str = Field(min_length=1, max_length=8000)
    conversation_id: uuid.UUID | None = None


class SourceResponse(BaseModel):
    # Citation returned with an assistant answer.
    document_id: uuid.UUID
    document_name: str
    page_number: int
    chunk_index: int
    score: float


class ChatResponse(BaseModel):
    # Grounded answer with its conversation and source references.
    conversation_id: uuid.UUID
    user_message_id: uuid.UUID
    assistant_message_id: uuid.UUID
    answer: str
    sources: list[SourceResponse]


class ConversationResponse(BaseModel):
    # Conversation summary returned to the workspace chat sidebar.
    id: uuid.UUID
    title: str
    created_at: datetime
    updated_at: datetime


class MessageResponse(BaseModel):
    # Persisted chat message returned in conversation history.
    id: uuid.UUID
    role: str
    content: str
    created_at: datetime
    sources: list[SourceResponse] = []
