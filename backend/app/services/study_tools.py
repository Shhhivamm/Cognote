# Grounded orchestration for exam, summary, explanation, quiz, and topic tools.

import uuid

from app.core.config import get_settings
from app.services.embedding_service import embed_texts
from app.services.gemini_service import generate_text
from app.services.vector_store import vector_store


FEATURE_INSTRUCTIONS = {
    "exam": "Write an exam-ready answer worth {marks} marks. Use an appropriate structure, headings, key points, and examples.",
    "summarize": "Summarize the requested chapter or topic into concise study notes with headings and key takeaways.",
    "explain": "Explain the requested concept in beginner-friendly language using an analogy and a simple example.",
    "quiz": "Create {question_count} multiple-choice questions. Include four options, the correct answer, and a brief explanation for each.",
    "important_topics": "Identify the most important topics in the retrieved material and explain why each deserves study attention.",
}


def run_study_tool(
    feature: str,
    prompt: str,
    user_id: uuid.UUID,
    workspace_id: uuid.UUID,
    marks: int,
    question_count: int,
) -> tuple[str, list[dict]]:
    # Retrieve workspace context and generate the selected grounded study output.
    settings = get_settings()
    query_vector = embed_texts([prompt])[0]
    hits = vector_store.search(
        query_vector,
        user_id,
        workspace_id,
        limit=5,
        score_threshold=settings.rag_similarity_threshold,
    )
    if not hits:
        return "I could not find enough supporting material in this workspace for that study tool.", []
    context = "\n\n".join(
        f"Source: {hit['document_name']} — Page {hit['page_number']}\n{hit['text']}"
        for hit in hits
    )
    instruction = FEATURE_INSTRUCTIONS[feature].format(marks=marks, question_count=question_count)
    system_instruction = (
        "You are Cognote, an intelligent study companion powered by RAG. "
        "Use only the retrieved context for factual claims, state when context is insufficient, "
        "and cite document names and page numbers. " + instruction
    )
    response = generate_text(
        f"Retrieved Context:\n{context}\n\nStudy Request:\n{prompt}",
        system_instruction=system_instruction,
    )
    return response, hits
