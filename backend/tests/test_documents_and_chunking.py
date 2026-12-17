# Document extraction and chunking regression tests.

from app.services.chunker import chunk_text

from .test_auth_and_workspaces import register


def test_chunker_creates_bounded_overlapping_chunks():
    # Verify long text is split into multiple approximate retrieval chunks.
    chunks = chunk_text(" ".join(["study"] * 1500), chunk_size=700, overlap=120)
    assert len(chunks) >= 3
    assert all(chunk.token_count <= 820 for chunk in chunks)


def test_document_upload_extraction_and_duplicate_detection(client):
    # Verify TXT extraction, chunk persistence, and duplicate rejection.
    headers = register(client, "documents@example.com")
    workspace = client.post(
        "/api/workspaces", headers=headers, json={"name": "Document Tests"}
    ).json()
    file_data = {"file": ("notes.txt", b"Routing protocols choose paths.", "text/plain")}
    response = client.post(
        f"/api/workspaces/{workspace['id']}/documents", headers=headers, files=file_data
    )
    assert response.status_code == 201
    assert response.json()["chunk_count"] == 1
    duplicate = client.post(
        f"/api/workspaces/{workspace['id']}/documents", headers=headers, files=file_data
    )
    assert duplicate.status_code == 409
