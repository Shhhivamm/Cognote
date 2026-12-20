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

## Vercel deployment

Cognote is configured for two Vercel projects because the frontend and FastAPI backend use different runtimes:

### 1. Deploy the API

Create a Vercel project from this repository with **Root Directory** set to `backend`.

Vercel detects `app/main.py` as the FastAPI entrypoint. Configure these production environment variables in the Vercel project:

```text
APP_ENV=production
DATABASE_URL=<managed PostgreSQL connection string>
QDRANT_URL=<Qdrant Cloud URL>
QDRANT_API_KEY=<Qdrant Cloud API key>
GEMINI_API_KEY=<Gemini API key>
GEMINI_CHAT_MODEL=gemini-3.5-flash-lite
GEMINI_EMBEDDING_MODEL=gemini-embedding-2
EMBEDDING_DIMENSIONS=768
JWT_SECRET_KEY=<long random production secret>
CORS_ORIGINS=https://your-cognote-frontend.vercel.app
STORAGE_BACKEND=s3
S3_ENDPOINT_URL=<S3-compatible endpoint>
S3_BUCKET_NAME=<bucket name>
S3_ACCESS_KEY_ID=<access key>
S3_SECRET_ACCESS_KEY=<secret key>
S3_REGION=auto
```

Use managed PostgreSQL, Qdrant Cloud, and S3-compatible object storage in production. Do not use the local Docker services or local upload storage on Vercel.

### 2. Deploy the frontend

Create a second Vercel project from the same repository with **Root Directory** set to `frontend`. Vercel will use `frontend/vercel.json` and build the Vite application.

Set this frontend environment variable:

```text
VITE_API_BASE_URL=https://your-cognote-api.vercel.app/api
```

After deployment, update the API project's `CORS_ORIGINS` to the final frontend domain and redeploy the API.

Vercel's FastAPI runtime loads the exported `app` instance as a Python Function; the backend must therefore keep durable state in PostgreSQL, Qdrant, and object storage rather than the function filesystem.

