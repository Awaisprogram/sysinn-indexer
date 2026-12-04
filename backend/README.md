# IndexPilot Backend (FastAPI + Neon PostgreSQL)

Production-ready Python backend for **IndexPilot**, an internal website indexing monitoring and technical SEO management platform.

## Architecture

- `app/main.py` — FastAPI entry point, CORS, APScheduler lifespan
- `app/core/` — Settings (`config.py`) and token encryption / API key guard (`security.py`)
- `app/database/` — Async SQLAlchemy 2.0 engine & session (`session.py`, `base.py`)
- `app/models/` — PostgreSQL models (`Website`, `Page`, `Sitemap`, `Scan`, `IndexingLog`, `GoogleConnection`, `ActivityLog`, `WorkspaceSetting`)
- `app/schemas/` — Pydantic v2 request/response schemas
- `app/api/` — RESTful routers (`/api/websites`, `/api/pages`, `/api/sitemaps`, `/api/scans`, `/api/indexing`, `/api/seo-audit`, `/api/google`, `/api/dashboard`)
- `app/services/` — Website management, recursive XML sitemap parser, technical SEO crawler
- `app/integrations/` — Google OAuth 2.0 & Search Console URL Inspection API
- `app/tasks/` — Background batch scanner & APScheduler daily scheduled scans

## Local Development (with `uv`)

```bash
cd backend
uv venv .venv
uv pip install --python .venv/bin/python -r requirements.txt
cp .env.example .env
# Edit .env with your Neon DATABASE_URL, SECRET_KEY, TOKEN_ENCRYPTION_KEY, and Google OAuth credentials
```

Run the server:

```bash
.venv/bin/uvicorn app.main:app --reload --port 8000
```

Interactive API docs: `http://localhost:8000/docs`

## Database Migrations (Alembic + Neon PostgreSQL)

1. Ensure `DATABASE_URL` in `.env` points to your Neon PostgreSQL instance.
2. Initialize/run migrations:

```bash
.venv/bin/alembic upgrade head
```

To generate a new migration after model changes:

```bash
.venv/bin/alembic revision --autogenerate -m "describe change"
.venv/bin/alembic upgrade head
```

## API Endpoints

- `GET /health` — Health check
- `GET/POST /api/websites`, `GET/PATCH/DELETE /api/websites/{id}` — Website CRUD
- `GET/POST /api/sitemaps`, `POST /api/sitemaps/{id}/fetch`, `DELETE /api/sitemaps/{id}` — Sitemap management & XML parsing
- `GET /api/pages?website_id=...` — Paginated & filtered URL explorer; `GET /api/pages/{id}/logs` — Inspection history
- `GET/POST /api/scans`, `POST /api/scans/{id}/cancel` — Background SEO & indexing scans
- `POST /api/indexing/inspect`, `GET /api/indexing/logs` — Real Google URL Inspection API (no fake Request Indexing endpoint)
- `GET /api/seo-audit?website_id=...` — Technical SEO audit summary
- `GET /api/google/auth-url`, `GET /api/google/callback`, `GET /api/google/status`, `GET /api/google/properties`, `DELETE /api/google/disconnect` — Google OAuth 2.0 & Search Console
- `GET /api/dashboard`, `PUT /api/dashboard/settings` — Dashboard aggregation & workspace settings

## Deployment (Separate Python Host + Vercel Frontend)

1. **Backend (Render / Railway / Fly.io)**:
   - Build command: `pip install -r requirements.txt` (or `uv pip install -r requirements.txt`)
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Set environment variables from `.env.example` (`DATABASE_URL` with `?sslmode=require`, `CORS_ORIGINS=https://your-app.vercel.app`, `FRONTEND_URL=https://your-app.vercel.app`, `GOOGLE_REDIRECT_URI=https://your-api.onrender.com/api/google/callback`).
2. **Frontend (Vercel)**:
   - Set `NEXT_PUBLIC_API_URL=https://your-api.onrender.com/api`.
   - If `API_AUTH_KEY` is set on the backend, set `NEXT_PUBLIC_API_AUTH_KEY` on Vercel.
