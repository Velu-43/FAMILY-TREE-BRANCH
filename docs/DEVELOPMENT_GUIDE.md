# Development Guide — FAMILY TREE BRANCH

**Status:** Active (`v0.2.0-mvp-foundation` — backend & web verified on Windows)

---

## 2. Run Locally on Windows (PowerShell)

### Option A — Full Stack With Docker PostgreSQL, Redis & MinIO (Recommended)
1. Start Docker Desktop on Windows.
2. Copy `infra\.env.example` to `backend\.env` and update `DJANGO_SECRET_KEY`.
3. Start infrastructure:
   `docker compose -f infra\docker-compose.yml up -d`
4. Apply migrations and run the backend API:
   `backend\.venv\Scripts\python.exe backend\manage.py migrate`
   `backend\.venv\Scripts\python.exe backend\manage.py runserver`
5. In a second terminal, run the web app:
   `npm --prefix web run dev`
6. Open `http://localhost:3000` (API Swagger docs: `http://localhost:8000/api/v1/docs/`).

### Option B — Quick Start Without Docker (SQLite fallback)
If Docker Desktop is stopped, `backend/config/settings/base.py` defaults to local SQLite and in-memory cache automatically:
- `backend\.venv\Scripts\python.exe backend\manage.py migrate`
- `backend\.venv\Scripts\python.exe backend\manage.py runserver`
- `npm --prefix web run dev`

*(Note: Use Option A / PostgreSQL before deploying or testing `pg_trgm` fuzzy search and Celery background workers.)*

---

## 1. Detected Windows Environment

- OS: Windows (PowerShell 5.1)
- Workspace: `c:\Users\VELAN\Desktop\FAMILY-TREE-BRANCH`
- Git: `2.56.1.windows.2`
- Python: `3.13.5` (always invoke `python`, not `py`)
- Node.js: `v26.15.1` · npm: `11.21.3`
- Docker: `29.10.2`
- Not installed yet: `flutter`, `pnpm`, native `psql`, native `redis-server`

---

## 2. Planned Local Workflow (Phase 1+)

1. Start infrastructure containers (PostgreSQL, Redis, MinIO) via Docker Compose inside `infra/`.
2. Run Django backend + Celery worker (either in a local Python venv or inside Docker).
3. Run Next.js frontend with `npm run dev`.
4. Commit clean module milestones to Git using feature branches (`feat/phase-1-infra`, `feat/phase-2-auth`, etc.).

Every exact PowerShell command will be explained and verified as each phase begins.

---

## 3. Coding Standards (Agreed Baseline)

- **Python:** `ruff` (lint + format), `mypy` (optional strict typing on services), `pytest` + `pytest-django`.
- **TypeScript:** `eslint`, `tsc --noEmit`, `prettier`, generated API types from OpenAPI schema.
- **Database:** Every schema change uses Django migrations; never edit applied migrations.
- **Security:** Never commit `.env` files, API keys, or test credentials.
- **Docs:** Update `CHANGELOG.md` and relevant `docs/*.md` files at the end of every phase.
