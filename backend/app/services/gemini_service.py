# Gemini Flash answer generation for grounded RAG responses.

from google import genai
from google.genai import types

from app.core.config import get_settings


SYSTEM_INSTRUCTION = """You are Chat With Your Notes, an AI academic study assistant.

Rules:
1. Prioritize the retrieved context.
2. Do not fabricate facts or references.
3. If the context is insufficient, say so clearly.
4. Explain concepts in simple, student-friendly language.
5. Use headings, bullets, tables, and examples when useful.
6. Cite sources using the document name and page number shown in the context.
7. Do not claim information exists in uploaded notes unless the context supports it.
8. Distinguish uploaded-material information from general knowledge.
"""


def generate_text(prompt: str, system_instruction: str = SYSTEM_INSTRUCTION, temperature: float = 0.2) -> str:
    # Generate text using the configured Gemini Flash model and system instruction.
    settings = get_settings()
    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured")
    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model=settings.gemini_chat_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=temperature,
        ),
    )
    answer = (response.text or "").strip()
    if not answer:
        raise RuntimeError("Gemini returned an empty answer")
    return answer


def generate_answer(question: str, context: str) -> str:
    # Generate a grounded answer using the standard academic assistant instruction.
    return generate_text(f"Retrieved Context:\n{context}\n\nStudent Question:\n{question}")


def stream_text(prompt: str, system_instruction: str = SYSTEM_INSTRUCTION, temperature: float = 0.2):
    # Stream Gemini text chunks as they are generated.
    settings = get_settings()
    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured")
    client = genai.Client(api_key=settings.gemini_api_key)
    response_stream = client.models.generate_content_stream(
        model=settings.gemini_chat_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=temperature,
        ),
    )
    for response in response_stream:
        text = (response.text or "")
        if text:
            yield text
