from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    # Application settings loaded from environment variables or `.env`.

    app_name: str = "Chat With Your Notes API"
    app_env: str = "development"
    api_v1_prefix: str = "/api"
    database_url: str = "postgresql+psycopg://note_ai:note_ai_password@localhost:5433/note_ai"
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: str | None = None
    gemini_api_key: str | None = None
    gemini_embedding_model: str = "gemini-embedding-2"
    gemini_chat_model: str = "gemini-3.5-flash-lite"
    embedding_dimensions: int = 768
    jwt_secret_key: str = "change-this-development-secret"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    upload_directory: str = "uploads"
    max_upload_size_mb: int = 20
    chunk_size_tokens: int = 700
    chunk_overlap_tokens: int = 120
    qdrant_collection_name: str = "note_ai_chunks"
    rag_similarity_threshold: float = 0.35
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    storage_backend: str = "local"
    s3_endpoint_url: str | None = None
    s3_bucket_name: str | None = None
    s3_access_key_id: str | None = None
    s3_secret_access_key: str | None = None
    s3_region: str = "auto"

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    # Return one cached settings instance for consistent application configuration.
    return Settings()

# Centralized environment-backed application configuration.

