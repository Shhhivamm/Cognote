# Qdrant collection management, filtered vector search, upsert, and deletion.

import uuid
from typing import Any

from qdrant_client import QdrantClient, models

from app.core.config import get_settings


class VectorStore:
    # Encapsulate all Qdrant access behind one application service.
    def __init__(self) -> None:
        settings = get_settings()
        self.collection_name = settings.qdrant_collection_name
        self.vector_size = settings.embedding_dimensions
        self.client = QdrantClient(
            url=settings.qdrant_url,
            api_key=settings.qdrant_api_key or None,
            timeout=10,
        )

    def ensure_collection(self) -> None:
        # Create the cosine-similarity collection when it does not exist.
        if not self.client.collection_exists(self.collection_name):
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=models.VectorParams(
                    size=self.vector_size,
                    distance=models.Distance.COSINE,
                ),
            )
            return
        collection = self.client.get_collection(self.collection_name)
        configured_size = collection.config.params.vectors.size
        if configured_size != self.vector_size:
            raise RuntimeError(
                f"Qdrant collection dimension is {configured_size}; configured dimension is {self.vector_size}"
            )

    def upsert_chunks(self, chunks: list[Any], document_name: str) -> None:
        # Insert or replace embedded chunks with searchable metadata payloads.
        points = []
        for chunk in chunks:
            if not chunk.embedding:
                continue
            points.append(
                models.PointStruct(
                    id=str(chunk.id),
                    vector=chunk.embedding,
                    payload={
                        "user_id": str(chunk.user_id),
                        "workspace_id": str(chunk.workspace_id),
                        "document_id": str(chunk.document_id),
                        "document_name": document_name,
                        "page_number": chunk.page_number,
                        "chunk_index": chunk.chunk_index,
                        "text": chunk.text,
                    },
                )
            )
        if points:
            self.ensure_collection()
            self.client.upsert(collection_name=self.collection_name, points=points, wait=True)

    def search(
        self,
        query_vector: list[float],
        user_id: uuid.UUID,
        workspace_id: uuid.UUID,
        limit: int = 5,
        score_threshold: float | None = None,
    ) -> list[dict[str, Any]]:
        # Search only vectors belonging to the authenticated user and workspace.
        self.ensure_collection()
        query_filter = models.Filter(
            must=[
                models.FieldCondition(key="user_id", match=models.MatchValue(value=str(user_id))),
                models.FieldCondition(key="workspace_id", match=models.MatchValue(value=str(workspace_id))),
            ]
        )
        response = self.client.query_points(
            collection_name=self.collection_name,
            query=query_vector,
            query_filter=query_filter,
            limit=limit,
            score_threshold=score_threshold,
            with_payload=True,
        )
        return [
            {"id": str(point.id), "score": point.score, **(point.payload or {})}
            for point in response.points
        ]

    def delete_document(self, document_id: uuid.UUID) -> None:
        # Remove all vectors belonging to a document from the collection.
        if not self.client.collection_exists(self.collection_name):
            return
        self.client.delete(
            collection_name=self.collection_name,
            points_selector=models.FilterSelector(
                filter=models.Filter(
                    must=[
                        models.FieldCondition(
                            key="document_id", match=models.MatchValue(value=str(document_id))
                        )
                    ]
                )
            ),
            wait=True,
        )


vector_store = VectorStore()
