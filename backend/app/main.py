from contextlib import asynccontextmanager

import psycopg
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from qdrant_client import QdrantClient
import logging

from app.core.config import get_settings
from app.api.auth import router as auth_router
from app.api.workspaces import router as workspace_router
from app.api.documents import router as document_router
from app.api.search import router as search_router
from app.api.chat import router as chat_router
from app.api.study import router as study_router
from app.database.connection import init_db
from app.services.vector_store import vector_store

settings = get_settings()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Initialize database tables while allowing health checks during DB downtime.
    try:
        init_db()
    except Exception:
        logger.exception("Database initialization failed; API is starting in degraded mode")
    try:
        vector_store.ensure_collection()
    except Exception:
        logger.exception("Qdrant collection initialization failed; API is starting in degraded mode")
    yield


app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(workspace_router)
app.include_router(document_router)
app.include_router(search_router)
app.include_router(chat_router)
app.include_router(study_router)


@app.get("/", tags=["health"])
def root() -> dict[str, str]:
    # Provide a useful response when the backend root URL is opened directly.
    return {
        "name": "Cognote API",
        "status": "ok",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    # Confirm that the FastAPI process is running.
    return {"status": "ok", "service": "api"}


@app.get("/api/health/dependencies", tags=["health"])
def dependency_health() -> dict[str, object]:
    # Check PostgreSQL and Qdrant independently and report degraded dependencies.
    dependencies: dict[str, str] = {}

    try:
        database_url = settings.database_url.replace(
            "postgresql+psycopg://", "postgresql://", 1
        )
        with psycopg.connect(database_url, connect_timeout=3) as connection:
            connection.execute("SELECT 1")
        dependencies["postgres"] = "ok"
    except Exception as error:
        dependencies["postgres"] = f"unavailable: {type(error).__name__}"

    try:
        client = QdrantClient(
            url=settings.qdrant_url,
            api_key=settings.qdrant_api_key,
            timeout=3,
        )
        client.get_collections()
        dependencies["qdrant"] = "ok"
    except Exception as error:
        dependencies["qdrant"] = f"unavailable: {type(error).__name__}"

    healthy = all(value == "ok" for value in dependencies.values())
    return {"status": "ok" if healthy else "degraded", "dependencies": dependencies}

# FastAPI application entry point and infrastructure health endpoints.

