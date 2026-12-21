# RAG chat persistence and citation regression tests.

from app.api import chat as chat_api
from app.services.gemini_service import response_style_instruction

from .test_auth_and_workspaces import register


def test_chat_persists_messages_and_sources(client, monkeypatch):
    # Replace Gemini/Qdrant orchestration with deterministic test retrieval.
    headers = register(client, "chat@example.com")
    workspace = client.post(
        "/api/workspaces", headers=headers, json={"name": "Chat Tests"}
    ).json()
    source_id = "00000000-0000-0000-0000-000000000001"
    monkeypatch.setattr(
        chat_api,
        "answer_question",
        lambda *args: (
            "Routing forwards packets using paths.",
            [{
                "document_id": source_id,
                "document_name": "notes.txt",
                "page_number": 1,
                "chunk_index": 0,
                "score": 0.91,
                "text": "Routing forwards packets.",
            }],
        ),
    )
    response = client.post(
        f"/api/workspaces/{workspace['id']}/chat",
        headers=headers,
        json={"question": "What is routing?"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["answer"]
    assert body["sources"][0]["document_name"] == "notes.txt"
    history = client.get(
        f"/api/workspaces/conversations/{body['conversation_id']}/messages",
        headers=headers,
    )
    assert history.status_code == 200
    assert len(history.json()) == 2


def test_stream_chat_returns_sse_events(client, monkeypatch):
    # Verify that streaming sends metadata, answer chunks, and completion data.
    headers = register(client, "stream@example.com")
    workspace = client.post(
        "/api/workspaces", headers=headers, json={"name": "Streaming Workspace"}
    ).json()
    monkeypatch.setattr(
        chat_api,
        "retrieve_context",
        lambda question, user_id, workspace_id: ("context", [{
            "document_id": "00000000-0000-0000-0000-000000000001",
            "document_name": "notes.txt",
            "page_number": 1,
            "chunk_index": 0,
            "score": 0.91,
            "text": "context",
        }]),
    )
    monkeypatch.setattr(chat_api, "stream_text", lambda prompt, **kwargs: iter(["First ", "chunk."]))
    response = client.post(
        f"/api/workspaces/{workspace['id']}/chat/stream",
        headers=headers,
        json={"question": "Test streaming"},
    )
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert '"type": "meta"' in response.text
    assert '"text": "First "' in response.text
    assert '"text": "chunk."' in response.text
    assert '"type": "done"' in response.text


def test_response_style_adapts_to_requested_length():
    # Ensure detailed and concise wording produce different answer-depth guidance.
    detailed = response_style_instruction("Give me a long detailed explanation with examples")
    concise = response_style_instruction("Explain this briefly")
    assert "Advantages" in detailed
    assert "concise" in concise
