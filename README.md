# MediStock AI — Healthcare Supply Chain Intelligence Platform

MediStock AI is a full-stack healthcare inventory, stockout prediction, expiry intelligence, smart redistribution, and procurement decision-support platform.

## Architecture Overview

- **Frontend (`frontend/`):** React 18, TypeScript, Vite, Tailwind CSS, React Router 6, Recharts, Material Symbols.
- **Backend (`backend/`):** Python, FastAPI modular monolith, SQLAlchemy 2, Alembic, SQLite (local dev) / PostgreSQL-ready, Pandas, NumPy, Scikit-learn (`RidgeLagForecaster`), ReportLab (PDF exports), PyJWT.
- **Documentation:** [DESIGN.md](DESIGN.md), [COMPONENTS.md](COMPONENTS.md), [SCREEN_MAP.md](SCREEN_MAP.md), [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

---

## Local Setup & Run Instructions

### 1. Backend Setup (FastAPI + SQLite + ML + PDF)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.seed
```

Start the backend API server (port `8000`):

```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Run the nightly intelligence recompute job manually:

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.jobs
```

### 2. Frontend Setup (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Running Tests & Builds

**Backend (`pytest`):**

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

**Frontend (`tsc && vite build`):**

```powershell
cd frontend
npm run build
```

---

## Key Features Implemented

- **Ledger-Backed Inventory (`stock_movements`):** Every batch creation, restock (`+100`), transfer, and soft-delete (`void`) writes an auditable ledger movement.
- **ML Demand Forecasting (`RidgeLagForecaster`):** Trained deterministically over 90 days of seeded `consumption_daily` history using Pandas and Scikit-learn `Ridge`.
- **Stockout & Expiry Intelligence:** Evaluates lead-time coverage, linear depletion, and 7/30/90-day FEFO expiry surplus (`available - expected_use_before_expiry`).
- **Human-in-the-Loop Approvals:** Redistribution proposals and procurement purchase orders require approver authorization and guard against duplicate decisions (`409 Conflict`).
- **Server-Side Exports:** Generates real downloadable PDF (ReportLab) and CSV reports across all 6 operational report categories.
