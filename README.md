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

Phase 2 will begin only after Phase 1 infrastructure has been verified.

