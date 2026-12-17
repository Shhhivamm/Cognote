# Shared isolated API test fixtures.

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.connection import Base, get_db
from app.main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    # Use an in-memory database and temporary upload directory for every test.
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    monkeypatch.setattr("app.api.documents.settings.upload_directory", str(tmp_path))
    monkeypatch.setattr("app.api.documents.vector_store.upsert_chunks", lambda *args, **kwargs: None)
    monkeypatch.setattr("app.api.documents.vector_store.delete_document", lambda *args, **kwargs: None)
    yield TestClient(app)
    app.dependency_overrides.clear()
