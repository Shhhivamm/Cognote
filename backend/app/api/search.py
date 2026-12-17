# Protected semantic search endpoint used by the future RAG pipeline.

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from app.api.dependencies import DbSession, get_current_user
from app.core.config import get_settings
from app.database.models import User, Workspace
from app.schemas.search import SearchRequest, SearchResponse
from app.services.embedding_service import EmbeddingNotConfigured, embed_texts
from app.services.vector_store import vector_store

router = APIRouter(prefix="/api/workspaces", tags=["semantic search"])
settings = get_settings()


@router.post("/{workspace_id}/search", response_model=SearchResponse)
def search_workspace(
    workspace_id: uuid.UUID,
    payload: SearchRequest,
    db: DbSession,
    current_user: User = Depends(get_current_user),
) -> SearchResponse:
    # Verify workspace ownership before generating or searching any vector.
    workspace = db.scalar(
        select(Workspace).where(Workspace.id == workspace_id, Workspace.user_id == current_user.id)
    )
    if workspace is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    try:
        query_vector = embed_texts([payload.query])[0]
        results = vector_store.search(
            query_vector,
            current_user.id,
            workspace_id,
            payload.limit,
            settings.rag_similarity_threshold,
        )
    except EmbeddingNotConfigured as error:
        raise HTTPException(status_code=503, detail=str(error))
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Semantic search unavailable: {type(error).__name__}")
    return SearchResponse(results=results)
