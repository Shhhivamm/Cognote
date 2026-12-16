# File validation and page-aware text extraction for supported document types.

from io import BytesIO
from pathlib import PurePath

from docx import Document as DocxDocument
from fastapi import UploadFile
from pypdf import PdfReader

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
ALLOWED_MIME_TYPES = {
    ".pdf": {"application/pdf"},
    ".docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
    },
    ".txt": {"text/plain", "application/octet-stream"},
}


def get_extension(filename: str) -> str:
    # Return a normalized extension from the client-provided filename.
    return PurePath(filename).suffix.lower()


def validate_upload(upload: UploadFile, size_bytes: int, max_size_mb: int) -> str:
    # Validate filename, extension, MIME type, and configured size limit.
    extension = get_extension(upload.filename or "")
    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file type. Allowed types are PDF, DOCX, and TXT")
    if upload.content_type not in ALLOWED_MIME_TYPES[extension]:
        raise ValueError("The uploaded file MIME type does not match its extension")
    if size_bytes == 0:
        raise ValueError("The uploaded file is empty")
    if size_bytes > max_size_mb * 1024 * 1024:
        raise ValueError(f"The uploaded file exceeds the {max_size_mb} MB limit")
    return extension


def extract_pages(filename: str, file_bytes: bytes, extension: str) -> list[str]:
    # Extract text while retaining page boundaries when the format supports them.
    if extension == ".pdf":
        pages = [page.extract_text() or "" for page in PdfReader(BytesIO(file_bytes)).pages]
    elif extension == ".docx":
        document = DocxDocument(BytesIO(file_bytes))
        pages = ["\n".join(paragraph.text for paragraph in document.paragraphs)]
    else:
        pages = [file_bytes.decode("utf-8-sig")]

    cleaned_pages = [page.strip() for page in pages]
    if not any(cleaned_pages):
        raise ValueError(
            "No extractable text was found. Scanned PDFs require OCR before indexing"
        )
    return cleaned_pages
