# AI Future Simulator - Decision Intelligence Platform

AI Future Simulator is a startup-grade SaaS application for simulating high-stakes decisions.

It combines:
- AI decision analysis (OpenAI)
- RAG knowledge retrieval (LangChain + FAISS)
- Monte Carlo forecasting (NumPy)
- scenario generation (best/likely/worst)
- interactive SaaS dashboards
- JWT authentication
- team workspaces and role-based access
- workspace invites + member management
- simulation history and downloadable PDF reports
- optional n8n risk alert automation

## Tech Stack

### Frontend
- Next.js (React + TypeScript)
- Tailwind CSS
- Framer Motion
- Recharts

### Backend
- FastAPI
- SQLAlchemy
- Alembic migrations
- JWT auth + bcrypt hashing
- OpenAI API
- LangChain + FAISS
- ReportLab (PDF)

### Data
- PostgreSQL (primary)
- SQLite fallback for quick local development

## Project Structure

```txt
ai-future-simulator/
  frontend/
    pages/
      index.tsx
      dashboard.tsx
      new-simulation.tsx
      results.tsx
      history.tsx
      workspace.tsx
      invite.tsx
      login.tsx
      signup.tsx
    components/
      Sidebar.tsx
      Navbar.tsx
      SimulationForm.tsx
      ChartPanel.tsx
      ScenarioCard.tsx
      RiskIndicator.tsx
  backend/
    main.py
    ai_engine.py
    rag_engine.py
    simulation_engine.py
    database.py
    models.py
    schemas.py
    auth_utils.py
    n8n_alerts.py
    routes/
      auth_routes.py
      workspace_routes.py
      simulation_routes.py
      report_routes.py
    alembic/
      versions/
  database/
    schema.sql
  n8n/
    workflows/high-risk-alert-workflow.json
```

## API Endpoints

### Auth
- `POST /api/signup`
- `POST /api/login`
- `GET /api/me`

### Workspace
- `GET /api/workspace`
- `POST /api/workspace/switch`
- `POST /api/workspace/create`
- `POST /api/workspace/invite` (owner/admin)
- `GET /api/workspace/invite/{token}`
- `POST /api/workspace/invite/accept`
- `PATCH /api/workspace/member/{membership_id}` (owner/admin)
- `DELETE /api/workspace/member/{membership_id}` (owner/admin)

### Simulation
- `POST /api/simulate` (owner/admin/analyst)
- `GET /api/simulations`
- `GET /api/simulation/{id}`

### Reports
- `GET /api/report/{id}`

## Roles

Workspace roles supported:
- `owner`
- `admin`
- `analyst`
- `viewer`

Permission model:
- `simulate`: owner/admin/analyst
- `history/results/report`: all workspace members
- `invite/create/edit/remove members`: owner/admin

## Local Setup

### Prerequisites
- Python 3.11 or 3.12 recommended
- Node.js 18+ (Node 20 recommended)
- PostgreSQL 16 (optional in local dev with SQLite fallback)

Note: Python 3.14 can fail on some pinned wheels (e.g. `pydantic-core`). Prefer Python 3.11/3.12 or Docker.

### 1) Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Run Alembic migration:

```bash
alembic -c alembic.ini upgrade head
```

Run backend:

```bash
python main.py
```

### 2) Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Frontend: `http://localhost:3000`  
Backend: `http://localhost:8000`

### 3) PostgreSQL (optional if not using SQLite fallback)

Use Docker Compose or local Postgres with `database/schema.sql`.

## Docker Setup

From project root:

```bash
docker compose up --build
```

Services:
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- PostgreSQL: `localhost:5432`

## n8n Risk Alert Integration

Backend can send alerts to n8n when `risk_score >= ALERT_RISK_THRESHOLD`.

Set environment variables:

```bash
N8N_WEBHOOK_URL=<your_n8n_webhook_url>
ALERT_RISK_THRESHOLD=70
```

Example workflow export:
- `n8n/workflows/high-risk-alert-workflow.json`

Integration details:
- backend module: `backend/n8n_alerts.py`
- alert metadata stored in simulation `insights_json.n8n_alert`

## Deployment Guidance

Recommended split:
- Frontend: Vercel
- Backend: Render / Fly.io / Railway (container)
- Database: Neon / Supabase / RDS

Required env vars:
- Backend: `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_EMBEDDING_MODEL`, `N8N_WEBHOOK_URL`, `ALERT_RISK_THRESHOLD`, `FRONTEND_URL`, `INVITE_EXPIRY_DAYS`
- Frontend: `NEXT_PUBLIC_API_BASE_URL`

## Notes

- If OpenAI API key is missing, AI and RAG modules fall back to deterministic local logic.
- Startup currently includes `Base.metadata.create_all(...)` for local convenience; Alembic remains the primary migration path.
