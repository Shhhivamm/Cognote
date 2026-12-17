# Normalization helpers applied before chunking and embedding.

import re


def clean_text(text: str) -> str:
    # Normalize whitespace while preserving paragraph boundaries.
    text = text.replace("\x00", " ").replace("\r\n", "\n").replace("\r", "\n")
    paragraphs = [re.sub(r"[ \t]+", " ", paragraph).strip() for paragraph in text.split("\n")]
    return "\n".join(paragraph for paragraph in paragraphs if paragraph)
