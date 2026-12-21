# Grounded orchestration for exam, summary, explanation, quiz, and topic tools.

import json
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
    "flashcards": "Create {question_count} flashcards with one clear question and one accurate answer per card. Return JSON only.",
}


def run_flashcards(
    prompt: str,
    user_id: uuid.UUID,
    workspace_id: uuid.UUID,
    question_count: int,
) -> tuple[list[dict], list[dict]]:
    # Retrieve workspace context and generate structured flashcards.
    settings = get_settings()
    query_vector = embed_texts([prompt])[0]
    hits = vector_store.search(
        query_vector,
        user_id,
        workspace_id,
        limit=8,
        score_threshold=settings.rag_similarity_threshold,
    )
    if not hits:
        return [], []
    context = "\n\n".join(
        f"Source: {hit['document_name']} — Page {hit['page_number']}\n{hit['text']}"
        for hit in hits
    )
    system_instruction = (
        "You are Cognote, an intelligent study companion powered by RAG. "
        "Use only the retrieved context for factual claims. Return only a valid JSON array, "
        "with no markdown fences or extra text. Each item must contain exactly two string fields: "
        "question and answer. Make the cards useful for revision and do not duplicate questions."
    )
    response = generate_text(
        f"Retrieved Context:\n{context}\n\nCreate exactly {question_count} flashcards about:\n{prompt}",
        system_instruction=system_instruction,
        temperature=0.3,
    )
    try:
        cards = json.loads(response)
    except json.JSONDecodeError as error:
        raise RuntimeError("Gemini returned invalid flashcard data") from error
    if not isinstance(cards, list):
        raise RuntimeError("Gemini returned invalid flashcard data")
    valid_cards = [
        {"question": card["question"].strip(), "answer": card["answer"].strip()}
        for card in cards
        if isinstance(card, dict) and isinstance(card.get("question"), str) and isinstance(card.get("answer"), str)
    ]
    if not valid_cards:
        raise RuntimeError("Gemini returned no usable flashcards")
    return valid_cards[:question_count], hits


def run_quiz(
    prompt: str,
    user_id: uuid.UUID,
    workspace_id: uuid.UUID,
    question_count: int,
) -> tuple[list[dict], list[dict]]:
    # Retrieve workspace context and generate a structured multiple-choice quiz.
    settings = get_settings()
    query_vector = embed_texts([prompt])[0]
    hits = vector_store.search(query_vector, user_id, workspace_id, limit=8, score_threshold=settings.rag_similarity_threshold)
    if not hits:
        return [], []
    context = "\n\n".join(f"Source: {hit['document_name']} — Page {hit['page_number']}\n{hit['text']}" for hit in hits)
    system_instruction = (
        "You are Cognote, an intelligent study companion powered by RAG. Use only the retrieved context. "
        "Return only valid JSON with no markdown. Return an array of objects containing question, options, "
        "answer_index, and explanation. options must contain exactly four strings and answer_index must be "
        "the zero-based index of the correct option."
    )
    response = generate_text(
        f"Retrieved Context:\n{context}\n\nCreate exactly {question_count} multiple-choice questions about:\n{prompt}",
        system_instruction=system_instruction,
        temperature=0.3,
    )
    try:
        questions = json.loads(response)
    except json.JSONDecodeError as error:
        raise RuntimeError("Gemini returned invalid quiz data") from error
    valid_questions = [
        {
            "question": item["question"].strip(),
            "options": [option.strip() for option in item["options"]],
            "answer_index": item["answer_index"],
            "explanation": item["explanation"].strip(),
        }
        for item in questions
        if isinstance(item, dict)
        and isinstance(item.get("question"), str)
        and isinstance(item.get("options"), list)
        and len(item["options"]) == 4
        and all(isinstance(option, str) for option in item["options"])
        and isinstance(item.get("answer_index"), int)
        and 0 <= item["answer_index"] < 4
        and isinstance(item.get("explanation"), str)
    ]
    if not valid_questions:
        raise RuntimeError("Gemini returned no usable quiz questions")
    return valid_questions[:question_count], hits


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
