# Cognote

**Your knowledge. Your AI.**

Cognote is an intelligent study companion powered by Retrieval-Augmented Generation (RAG). Students can create private study workspaces, upload academic material, ask questions grounded in their notes, generate study aids, and inspect the source documents behind answers.

## What Cognote does

- Secure registration and JWT authentication.
- Private workspaces with user-level data isolation.
- PDF, DOCX, and TXT document upload.
- Page-aware text extraction and duplicate detection.
- Approximate token chunking with overlap.
- Gemini embeddings and Qdrant vector indexing.
- Workspace-filtered semantic retrieval.
- RAG chat with Gemini answers and source citations.
- Exam answers, summaries, simple explanations, quizzes, and important-topic discovery.
- Responsive black, green, and white web interface with conversation history.

## Technology

- Frontend: React, Vite, Tailwind CSS, Axios, Lucide React, React Markdown.
- Backend: Python, FastAPI, Pydantic, SQLAlchemy.
- AI: Google Gemini through the official `google-genai` SDK.
- Storage: PostgreSQL for application data and Qdrant for vector search.
- Infrastructure: Docker Compose.

## Prerequisites

- Python 3.11 or newer
- Node.js 20 or newer and npm
- Docker Desktop with Docker Compose
- Gemini API key

## Local setup

From the repository root:

```powershell
cd S:\Projects\Note-AI
Copy-Item .env.example .env
```

Open `.env` and set:

```env
GEMINI_API_KEY=your_gemini_api_key
```

The default PostgreSQL host port is `5433` to avoid conflicts with a local PostgreSQL installation.

Start infrastructure:

```powershell
docker compose up -d
docker compose ps
```

Install backend dependencies:

```powershell
python -m pip install -r backend/requirements.txt
```

Start the API in a separate terminal:

```powershell
uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Start Cognote in another terminal:

```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Useful URLs

- Cognote: [http://127.0.0.1:5173](http://127.0.0.1:5173)
- FastAPI Swagger: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- API health: [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)
- Dependency health: [http://127.0.0.1:8000/api/health/dependencies](http://127.0.0.1:8000/api/health/dependencies)
- Qdrant dashboard: [http://127.0.0.1:6333/dashboard](http://127.0.0.1:6333/dashboard)

## Basic usage

1. Register or log in.
2. Create a study workspace.
3. Upload a PDF, DOCX, or TXT file.
4. Wait until the document shows as indexed.
5. Ask a question in the Cognote chat.
6. Review the generated answer and source citations.
7. Open Settings for account and service status.

## Automated verification

The test suite uses isolated SQLite fixtures and mocks external vector operations, so it does not consume Gemini quota:

```powershell
pytest
npm --prefix frontend run build
```

## Important configuration

Never commit `.env` or expose `GEMINI_API_KEY` to the frontend. The frontend only receives the API base URL; Gemini credentials remain backend-only.


