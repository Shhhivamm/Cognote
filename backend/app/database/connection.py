from collections.abc import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    # Base class inherited by all SQLAlchemy ORM models.

    pass


settings = get_settings()
engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    # Provide one database session per request and always close it afterward.
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    # Import models and create missing tables in the configured database.
    from app.database import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_document_columns()


def _migrate_document_columns() -> None:
    # Add columns introduced after the initial Phase 4 schema without deleting data.
    if not inspect(engine).has_table("documents"):
        return
    existing_columns = {column["name"] for column in inspect(engine).get_columns("documents")}
    new_columns = {
        "chunk_count": "INTEGER NOT NULL DEFAULT 0",
        "embedding_status": "VARCHAR(20) NOT NULL DEFAULT 'pending'",
        "embedding_error": "TEXT",
        "vector_status": "VARCHAR(20) NOT NULL DEFAULT 'pending'",
        "vector_error": "TEXT",
    }
    missing_columns = {
        name: definition for name, definition in new_columns.items() if name not in existing_columns
    }
    if missing_columns:
        with engine.begin() as connection:
            for name, definition in missing_columns.items():
                connection.execute(text(f"ALTER TABLE documents ADD COLUMN {name} {definition}"))

# SQLAlchemy engine, session, and schema initialization helpers.

