# Approximate token-aware chunking with paragraph and heading preservation.

import re
from dataclasses import dataclass


@dataclass
class TextChunk:
    # Chunk content and its approximate whitespace-token count.
    text: str
    token_count: int


def token_count(text: str) -> int:
    # Use whitespace tokens as a stable approximation without a model-specific tokenizer.
    return len(re.findall(r"\S+", text))


def _is_heading(paragraph: str) -> bool:
    # Detect common academic section headings to repeat them in later chunks.
    words = paragraph.split()
    return (
        len(words) <= 12
        and (paragraph.endswith(":") or paragraph.isupper() or re.match(r"^(chapter|unit|section)\b", paragraph, re.I))
    )


def chunk_text(text: str, chunk_size: int = 700, overlap: int = 120) -> list[TextChunk]:
    # Split paragraphs into bounded chunks and carry overlap from the previous chunk.
    paragraphs = [part.strip() for part in text.split("\n") if part.strip()]
    chunks: list[TextChunk] = []
    current: list[str] = []
    current_tokens = 0
    active_heading = ""

    for paragraph in paragraphs:
        if _is_heading(paragraph):
            active_heading = paragraph
        words = paragraph.split()
        if len(words) > chunk_size:
            parts = [words[index:index + chunk_size] for index in range(0, len(words), chunk_size)]
        else:
            parts = [words]
        for part in parts:
            part_text = " ".join(part)
            part_tokens = len(part)
            if current and current_tokens + part_tokens > chunk_size:
                chunk_text_value = "\n".join(current)
                chunks.append(TextChunk(chunk_text_value, token_count(chunk_text_value)))
                overlap_words = " ".join(" ".join(current).split()[-overlap:])
                current = ([active_heading] if active_heading and active_heading not in overlap_words else [])
                current.extend(overlap_words.split())
                current_tokens = len(current)
            current.append(part_text)
            current_tokens += part_tokens

    if current:
        value = "\n".join(current)
        chunks.append(TextChunk(value, token_count(value)))
    return chunks
