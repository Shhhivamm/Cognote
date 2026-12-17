# RAG chat persistence and citation regression tests.

from app.api import chat as chat_api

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
