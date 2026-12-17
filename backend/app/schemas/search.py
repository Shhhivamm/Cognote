# Request and response schemas for workspace-scoped semantic search.

from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    # Natural-language query embedded and searched against the workspace vectors.
    query: str = Field(min_length=1, max_length=2000)
    limit: int = Field(default=5, ge=1, le=20)


class SearchResult(BaseModel):
    # Search result containing the matching chunk and citation metadata.
    id: str
    score: float
    document_name: str
    document_id: str
    page_number: int
    chunk_index: int
    text: str


class SearchResponse(BaseModel):
    # Semantic search response for later RAG orchestration.
    results: list[SearchResult]
