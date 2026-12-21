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

STUDY_MODE_INSTRUCTIONS = {
    "default": "Answer the student's question directly and clearly.",
    "explain": "Explain the concept simply, using an intuitive analogy and a short example when useful.",
    "summarize": "Summarize the relevant material in concise bullet points, highlighting the main ideas and important terms.",
    "exam": "Write a well-structured exam-ready answer with definitions, key points, and a concise conclusion.",
    "quiz": "Create a short practice quiz from the relevant material. Include questions first, then answers with brief explanations.",
}


def mode_instruction(mode: str) -> str:
    # Return the focused instruction for a supported study mode.
    return STUDY_MODE_INSTRUCTIONS.get(mode, STUDY_MODE_INSTRUCTIONS["default"])


def response_style_instruction(question: str) -> str:
    # Adapt answer depth and structure to explicit wording in the student's request.
    normalized = question.lower()
    detailed_terms = ("long", "detailed", "in detail", "deeply", "comprehensive", "elaborate", "explain fully")
    concise_terms = ("short", "brief", "in one line", "quickly", "summarize briefly", "concise")
    if any(term in normalized for term in detailed_terms):
        return (
            "The student requested a detailed response. Give a thorough, well-organized answer. "
            "Use relevant headings such as Definition, Need or Purpose, How It Works, Example, "
            "Advantages, Disadvantages or Limitations, and Conclusion. Include only sections that "
            "fit the topic, and do not invent details that are not supported by the retrieved context."
        )
    if any(term in normalized for term in concise_terms):
        return "The student requested a concise response. Give only the essential points without unnecessary expansion."
    return (
        "Use a medium-depth answer by default: define the concept, explain the key idea clearly, "
        "and include an example or practical relevance when supported by the retrieved context."
    )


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


def generate_answer(question: str, context: str, mode: str = "default") -> str:
    # Generate a grounded answer using the selected study mode.
    instruction = f"{SYSTEM_INSTRUCTION}\n\nStudy mode instruction:\n{mode_instruction(mode)}\n\nResponse style instruction:\n{response_style_instruction(question)}"
    return generate_text(f"Retrieved Context:\n{context}\n\nStudent Question:\n{question}", system_instruction=instruction)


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
