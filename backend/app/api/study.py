# HTTP endpoint for advanced grounded study tools.

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from app.api.dependencies import DbSession, get_current_user
from app.database.models import User, Workspace
from app.schemas.study import Flashcard, QuizQuestion, StudyRequest, StudyResponse, StudySource
from app.services.embedding_service import EmbeddingNotConfigured
from app.services.study_tools import run_flashcards, run_quiz, run_study_tool

router = APIRouter(prefix="/api/workspaces", tags=["study tools"])


@router.post("/{workspace_id}/study", response_model=StudyResponse)
def study_tool(
    workspace_id: uuid.UUID,
    payload: StudyRequest,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> StudyResponse:
    # Enforce workspace ownership before retrieving context or calling Gemini.
    workspace = db.scalar(
        select(Workspace).where(Workspace.id == workspace_id, Workspace.user_id == current_user.id)
    )
    if workspace is None:
        raise HTTPException(status_code=404, detail="Workspace not found")
    try:
        quiz = []
        if payload.feature == "flashcards":
            flashcards, hits = run_flashcards(payload.prompt, current_user.id, workspace_id, payload.question_count)
            answer = ""
        elif payload.feature == "quiz":
            quiz, hits = run_quiz(payload.prompt, current_user.id, workspace_id, payload.question_count)
            answer = ""
        else:
            answer, hits = run_study_tool(payload.feature, payload.prompt, current_user.id, workspace_id, payload.marks, payload.question_count)
    except EmbeddingNotConfigured as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Study tool unavailable: {type(error).__name__}")
    return StudyResponse(
        feature=payload.feature,
        answer=answer,
        sources=[
            StudySource(
                document_id=uuid.UUID(hit["document_id"]),
                document_name=hit["document_name"],
                page_number=hit["page_number"],
                chunk_index=hit["chunk_index"],
                score=hit["score"],
            )
            for hit in hits
        ],
        flashcards=[Flashcard.model_validate(card) for card in flashcards] if payload.feature == "flashcards" else [],
        quiz=[QuizQuestion.model_validate(question) for question in quiz],
    )
