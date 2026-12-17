# Chat With Your Notes

AI-powered RAG study assistant. This repository is being built incrementally, one verified phase at a time.

## Phase 1: Project initialization and infrastructure

Implemented:

- Vite + React frontend with Tailwind CSS, Axios, React Router DOM, Lucide React, and React Markdown dependencies.
- FastAPI backend with environment-based settings.
- Docker Compose services for PostgreSQL 16 and Qdrant.
- API health endpoints for the backend and its database/vector-store dependencies.
- Frontend API client and a connection-status screen.
- `.env.example` configuration template.

## Run locally

1. Copy `.env.example` to `.env`.
2. Start infrastructure:

   ```powershell
   docker compose up -d
   ```

   PostgreSQL is exposed on host port `5433` to avoid conflicts with an existing local PostgreSQL installation.

3. Install backend dependencies and start FastAPI:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```

4. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open <http://localhost:5173>. The backend API is available at <http://localhost:8000>, and its interactive documentation is at <http://localhost:8000/docs>.

## Verification endpoints

- `GET http://localhost:8000/api/health` checks that FastAPI is running.
- `GET http://localhost:8000/api/health/dependencies` checks PostgreSQL and Qdrant connectivity.
- Qdrant dashboard: <http://localhost:6333/dashboard>

## Phase 2: Database models and authentication

Implemented:

- SQLAlchemy database connection and session management.
- `users` table with UUID identifiers, unique email addresses, timestamps, and password hashes.
- Argon2 password hashing.
- JWT access-token creation and validation using `.env` settings.
- Registration, login, and current-user endpoints.
- Bearer-token dependency for protecting future workspace and document endpoints.

Authentication endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token required)

To verify through Swagger, open <http://127.0.0.1:8000/docs>, register a user, copy the returned `access_token`, click **Authorize**, enter `Bearer <token>`, and call `/api/auth/me`.

The API starts in degraded mode when PostgreSQL is unavailable, but registration and login require a working database connection. Before shared or production use, replace the development `JWT_SECRET_KEY` in `.env` with a strong secret.

Phase 3 adds workspace management after Phase 2 verification.

## Phase 3: Workspace management

Implemented:

- User-owned `workspaces` table with UUID identifiers.
- Create, list, retrieve, update, and delete workspace endpoints.
- Ownership filtering on every workspace query.
- Request validation and `404 Not Found` responses for inaccessible workspaces.

Workspace endpoints require a bearer token:

- `POST /api/workspaces`
- `GET /api/workspaces`
- `GET /api/workspaces/{workspace_id}`
- `PUT /api/workspaces/{workspace_id}`
- `DELETE /api/workspaces/{workspace_id}`

Phase 4 adds document upload and text extraction after workspace management verification.

## Phase 4: Document upload and text extraction

Implemented:

- Authenticated PDF, DOCX, and TXT uploads scoped to a workspace.
- File extension, MIME type, empty-file, and maximum-size validation.
- SHA-256 duplicate detection per workspace.
- Secure per-user and per-workspace original-file storage.
- Page-aware text extraction for PDFs and logical text extraction for DOCX/TXT.
- Extraction status and safe error messages, including an OCR extension message for scanned PDFs.
- Document list, detail, and delete endpoints.

Document endpoints require a bearer token:

- `POST /api/workspaces/{workspace_id}/documents`
- `GET /api/workspaces/{workspace_id}/documents`
- `GET /api/documents/{document_id}`
- `DELETE /api/documents/{document_id}`

## Phase 5: Chunking and Gemini embeddings

Implemented:

- Text cleaning before chunking.
- Approximate 700-token chunks with 120-token overlap.
- Paragraph and academic-heading preservation during chunking.
- `DocumentChunk` persistence with page numbers and chunk indexes.
- Official `google-genai` integration using Gemini Embedding 2.
- Configurable embedding dimensions with response-dimension validation.
- Explicit embedding states: `pending`, `embedded`, and `failed`.
- No fake embeddings when `GEMINI_API_KEY` is missing or the provider fails.

Document details now include chunk text, token counts, and embeddings when available. Without a configured Gemini key, uploads remain successfully extracted with `embedding_status: pending` so they can be embedded after configuration.

## Phase 6: Qdrant vector storage and retrieval

Implemented:

- Automatic Qdrant collection creation with configurable dimensions and cosine distance.
- Batch chunk upsert with document, workspace, user, page, and text payload metadata.
- Workspace- and user-filtered semantic similarity search.
- Configurable similarity threshold and result limit.
- Vector deletion when a document is deleted.
- Retry indexing for existing documents through `POST /api/documents/{document_id}/index`.
- Separate `vector_status` and `vector_error` tracking.
- Qdrant client/server version alignment.

Semantic search endpoint:

- `POST /api/workspaces/{workspace_id}/search`

Phase 7 adds the RAG answer-generation pipeline.

## Phase 7: RAG chat and source citations

Implemented:

- User-owned conversations and persisted messages.
- Workspace-scoped RAG chat endpoint.
- Query embedding, top-five filtered Qdrant retrieval, and similarity thresholding.
- Grounded Gemini Flash answer generation with anti-hallucination instructions.
- Persisted document/page/chunk source citations for assistant messages.
- Conversation listing, message history, and conversation deletion.
- Explicit insufficient-context responses and provider failure handling.

Chat endpoints:

- `POST /api/workspaces/{workspace_id}/chat`
- `GET /api/workspaces/{workspace_id}/conversations`
- `GET /api/workspaces/conversations/{conversation_id}/messages`
- `DELETE /api/workspaces/conversations/{conversation_id}`

The configured chat model is `gemini-3.5-flash-lite`; it can be changed through `GEMINI_CHAT_MODEL`.

## Early UI integration for local testing

The frontend now provides a lightweight browser workflow for the completed phases:

- Register and log in without manually calling authentication endpoints.
- Persist the JWT in browser storage.
- Create and select workspaces without copying workspace IDs.
- Upload PDF, DOCX, and TXT files.
- View document extraction, chunk, and embedding statuses.

Start it with:

```powershell
cd frontend
npm run dev
```

Open <http://127.0.0.1:5173>. This is an early testing UI; the complete study dashboard and chat interface remain part of the later frontend integration phase.

## Phase 8: Cognote frontend integration

Implemented:

- Cognote branding with the line “Your knowledge. Your AI.”
- ChatGPT-style responsive chat layout.
- Branded registration and login screens.
- Persistent JWT session and automatic API authorization.
- Workspace selector and conversation sidebar.
- New conversation flow and persisted conversation history.
- Markdown-rendered RAG answers with source citation chips.
- Suggested study prompts and loading states.
- Knowledge-base upload and document deletion panel.
- Responsive mobile sidebar and chat composer.

Start the frontend with:

```powershell
cd frontend
npm run dev
```

Open <http://127.0.0.1:5173>.

## Phase 9: Advanced study tools

Implemented:

- Exam-mode answers for 2, 5, and 10 marks.
- Chapter/topic summarization.
- Beginner-friendly “Explain Simply” responses.
- Grounded MCQ quiz generation with answers and explanations.
- Important-topic identification from retrieved material.
- Source citations and workspace ownership checks for every tool.

Study tools endpoint:

- `POST /api/workspaces/{workspace_id}/study`

Request example:

```json
{
  "feature": "exam",
  "prompt": "Explain routing protocols",
  "marks": 10,
  "question_count": 5
}
```

Supported `feature` values are `exam`, `summarize`, `explain`, `quiz`, and `important_topics`.

Phase 10 covers automated test coverage, performance, error handling, and final documentation.

## Phase 10: Verification and handoff

Implemented:

- Isolated pytest fixtures using SQLite and temporary upload storage.
- Authentication and invalid-credential regression tests.
- Workspace ownership-isolation tests.
- Document extraction and duplicate-upload tests.
- Chunking boundary tests.
- RAG message persistence and citation tests with deterministic retrieval mocks.
- Final local verification commands.

Run the automated checks from the repository root:

```powershell
python -m pip install -r backend/requirements.txt
pytest
npm --prefix frontend run build
```

The automated tests do not consume Gemini quota or require live Qdrant/PostgreSQL services. Live integration verification remains available through the Cognote UI and Swagger.

