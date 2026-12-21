# Validated request and response schemas for advanced study tools.

from typing import Literal
import uuid

from pydantic import BaseModel, Field


class StudyRequest(BaseModel):
    # Feature request grounded in the selected workspace.
    feature: Literal["exam", "summarize", "explain", "quiz", "important_topics", "flashcards"]
    prompt: str = Field(min_length=1, max_length=4000)
    marks: Literal[2, 5, 10] = 5
    question_count: int = Field(default=5, ge=1, le=15)


class StudySource(BaseModel):
    # Citation metadata for an advanced study response.
    document_id: uuid.UUID
    document_name: str
    page_number: int
    chunk_index: int
    score: float


class Flashcard(BaseModel):
    # A question and answer pair generated from the workspace notes.
    question: str
    answer: str


class QuizQuestion(BaseModel):
    # A multiple-choice question with its correct option and explanation.
    question: str
    options: list[str] = Field(min_length=2, max_length=6)
    answer_index: int = Field(ge=0, le=5)
    explanation: str


class StudyResponse(BaseModel):
    # Generated study response and supporting source references.
    feature: str
    answer: str
    sources: list[StudySource]
    flashcards: list[Flashcard] = []
    quiz: list[QuizQuestion] = []
