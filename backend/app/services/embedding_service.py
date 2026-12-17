# Gemini Embedding 2 integration with explicit configuration and dimension checks.

from google import genai
from google.genai import types

from app.core.config import get_settings


class EmbeddingNotConfigured(Exception):
    # Raised when embedding work is requested without a Gemini API key.
    pass


def embed_texts(texts: list[str]) -> list[list[float]]:
    # Generate one embedding per input text through the official Google GenAI SDK.
    settings = get_settings()
    if not settings.gemini_api_key:
        raise EmbeddingNotConfigured("GEMINI_API_KEY is not configured")
    client = genai.Client(api_key=settings.gemini_api_key)
    result = client.models.embed_content(
        model=settings.gemini_embedding_model,
        contents=texts,
        config=types.EmbedContentConfig(output_dimensionality=settings.embedding_dimensions),
    )
    embeddings = [list(embedding.values or []) for embedding in (result.embeddings or [])]
    if len(embeddings) != len(texts):
        raise RuntimeError("Gemini returned an unexpected number of embeddings")
    if any(len(embedding) != settings.embedding_dimensions for embedding in embeddings):
        raise RuntimeError("Gemini returned embeddings with an unexpected dimension")
    return embeddings
