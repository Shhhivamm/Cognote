# Retrieval and grounded answer orchestration for workspace chat.

import uuid

from app.core.config import get_settings
from app.services.embedding_service import embed_texts
from app.services.gemini_service import generate_answer
from app.services.vector_store import vector_store


def answer_question(question: str, user_id: uuid.UUID, workspace_id: uuid.UUID) -> tuple[str, list[dict]]:
    # Embed the query, retrieve filtered chunks, and generate a grounded response.
    settings = get_settings()
    query_vector = embed_texts([question])[0]
    hits = vector_store.search(
        query_vector,
        user_id,
        workspace_id,
        limit=5,
        score_threshold=settings.rag_similarity_threshold,
    )
    if not hits:
        return (
            "I could not find enough supporting material in this workspace to answer that question.",
            [],
        )
    context = "\n\n".join(
        f"Source: {hit['document_name']} — Page {hit['page_number']}\n{hit['text']}"
        for hit in hits
    )
    return generate_answer(question, context), hits
