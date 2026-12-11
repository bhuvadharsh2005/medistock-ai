# MediStock AI — Deployment Guide

This guide covers running MediStock AI as containers with PostgreSQL behind
nginx, plus local development.

---

## 1. Architecture

```
            ┌─────────────────────────────┐
 browser ──▶│ frontend (nginx :80)        │
            │  • serves React build       │
            │  • proxies /api → backend   │
            │  • blocks /internal         │
            └──────────────┬──────────────┘
                           │ /api
            ┌──────────────▼──────────────┐        ┌──────────────┐
            │ backend (uvicorn :8000)     │───────▶│ postgres:16  │
            │  • FastAPI + SQLAlchemy     │        │  (volume)    │
            │  • migrates + seeds on boot │        └──────────────┘
            └─────────────────────────────┘
```

- Only the **frontend** port is published (`WEB_PORT`, default `8080`).
- The backend is reachable only on the internal Docker network.
- `/internal/*` maintenance jobs are blocked at the nginx edge.

---

## 2. Prerequisites

- Docker Engine 24+ and Docker Compose v2 (`docker compose version`).
- No local Python/Node required for the container path.

---

## 3. First deployment

```bash
# 1. Create your environment file from the template
cp .env.production.example .env

# 2. Edit .env and replace every CHANGE_ME value
#    (generate secrets with: python -c "import secrets; print(secrets.token_urlsafe(48))")

# 3. Build and start
docker compose up -d --build

# 4. Watch startup (migrations, optional seed, uvicorn)
docker compose logs -f backend
```

Open `http://localhost:8080` (or your configured `WEB_PORT` / public URL) and
sign in with a seeded demo account. Rotate `DEMO_USER_PASSWORD` in `.env`
before sharing the instance.

### First-boot behaviour
The backend entrypoint:
1. Waits for PostgreSQL to accept connections.
2. Runs `alembic upgrade head`.
3. Seeds demo data if `SEED_ON_STARTUP=1` (idempotent — skipped on later boots).
4. Starts `uvicorn`.

---

## 4. Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `ENV` | yes | `production` | `production` blocks default secrets and dev-token |
| `ALLOW_DEV_TOKEN` | yes | `false` | Must stay `false` in production |
| `WEB_PORT` | no | `8080` | Host port for the frontend |
| `POSTGRES_USER` / `POSTGRES_DB` | no | `medistock` | Database credentials |
| `POSTGRES_PASSWORD` | **yes** | — | Database password |
| `JWT_SECRET` | **yes** | — | ≥32 chars random; startup fails if weak/default in prod |
| `INTERNAL_JOB_SECRET` | **yes** | — | Header secret for `/internal/jobs/*` |
| `CORS_ORIGINS` | yes | `http://localhost:8080` | Comma-separated allowed origins |
| `SEED_ON_STARTUP` | no | `1` | Seed demo data on first boot |
| `DEMO_USER_PASSWORD` | yes (if seeding) | `medistock-demo` | Password for seeded demo users |

> `ENV=production` makes `app/config.py` refuse to boot if `JWT_SECRET` or
> `INTERNAL_JOB_SECRET` are still the development defaults.

---

## 5. Operations

```bash
docker compose ps
docker compose logs -f backend
docker compose logs -f frontend

# Apply new migrations (safe to run repeatedly)
docker compose exec backend alembic upgrade head

# Re-run the nightly intelligence recompute manually
docker compose exec backend python -m app.jobs

# Open a psql shell
docker compose exec db psql -U medistock -d medistock

# Stop / destroy
docker compose down          # stop, keep data
docker compose down -v       # stop and DELETE the database volume
```

### Database backups
```bash
docker compose exec -T db pg_dump -U medistock medistock > backup_$(date +%F).sql
```

---

## 6. Post-deploy smoke tests

```bash
BASE=http://localhost:8080

# SPA is served by nginx
curl -s -o /dev/null -w "spa: %{http_code}\n" $BASE                       # 200

# Backend health (not exposed publicly; check inside the container)
docker compose exec backend python -c \
  "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/health').read().decode())"

# Unauthenticated API call must be rejected
curl -s -o /dev/null -w "dashboard anon: %{http_code}\n" \
  $BASE/api/v1/dashboard/summary                                          # 401

# Login and authenticated call
TOKEN=$(curl -s -X POST $BASE/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"elena.vance@medistock.ai","password":"<DEMO_USER_PASSWORD>"}' | jq -r .access_token)
curl -s -o /dev/null -w "dashboard auth: %{http_code}\n" \
  -H "Authorization: Bearer $TOKEN" $BASE/api/v1/dashboard/summary        # 200
```

RBAC spot check: a `viewer` token must receive `403` on
`POST /api/v1/transfers/proposals/{id}/decision`.

---

## 7. Security checklist

- [ ] `ENV=production`, `ALLOW_DEV_TOKEN=false`
- [ ] Strong `POSTGRES_PASSWORD`, `JWT_SECRET`, `INTERNAL_JOB_SECRET`
- [ ] `DEMO_USER_PASSWORD` rotated (or `SEED_ON_STARTUP=0` + manual provisioning)
- [ ] `CORS_ORIGINS` set to the real public origin(s)
- [ ] TLS terminated in front of nginx (reverse proxy / load balancer) + HSTS
- [ ] Database volume backed up and not publicly reachable
- [ ] `/internal/*` remains unreachable from the internet
- [ ] Rotate demo credentials or disable demo accounts before real use

---

## 8. Local development (non-container)

```bash
# Backend
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt      # Windows
.venv/Scripts/alembic upgrade head
.venv/Scripts/python -m app.seed
.venv/Scripts/uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev        # http://localhost:5173, proxies /api → 127.0.0.1:8000
```

The frontend shows a **Quick Demo Sign-In** button only in development builds.

---

## 9. Continuous integration

`.github/workflows/ci.yml` runs on push/PR:
- backend: `pytest -q`
- frontend: `npm ci` → `npm test` → `npm run build`
- docker: builds both images to catch Dockerfile regressions

---

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Backend exits: "Production startup blocked" | default `JWT_SECRET`/`INTERNAL_JOB_SECRET` | set strong secrets in `.env` |
| `502` from frontend | backend still starting or crashed | `docker compose logs -f backend` |
| Login returns 401 | DB not seeded or wrong password | check `SEED_ON_STARTUP`, `DEMO_USER_PASSWORD` |
| CORS error in browser | `CORS_ORIGINS` mismatch | set exact scheme+host+port |
| Data disappears after `down -v` | volume deleted | use `docker compose down` (without `-v`) |

---

## 11. Deploy on Render (blueprint)

The repo ships `render.yaml`, which provisions **Postgres + two Docker web
services** (API and web) in one click.

### One-time setup
1. Push the repo to GitHub (**private** recommended).
2. Render Dashboard → **New → Blueprint** → select the repo.
3. Render reads `render.yaml` and creates:
   - `medistock-db` (Postgres)
   - `medistock-api` (Docker, `backend/Dockerfile`, health check `/health`)
   - `medistock-web` (Docker, `frontend/Dockerfile`, nginx)
4. Render **generates** `JWT_SECRET`, `INTERNAL_JOB_SECRET`, and
   `DEMO_USER_PASSWORD`, and injects `DATABASE_URL`. Nothing secret is in git.

### After the first deploy
- Open the `medistock-api` URL; it should return `{"status":"ok",...}` at `/health`.
- **Service URLs are wired automatically.** `medistock-web` gets its API target
  from Render's `fromService` (`BACKEND_SCHEME=http`, `BACKEND_HOSTPORT=<api host:port>`,
  resolved over Render's private network) and the API gets `CORS_ORIGINS` from the
  web service's public URL. Render re-resolves these
  on every Blueprint sync, so a `-xxxx` URL suffix can never break the proxy.
  If you ever rename a service, update the `fromService` names in `render.yaml`.
- Open the web URL — there is **no login page**. The app calls
  `POST /auth/demo-login` on load and auto-signs-in as the seeded approver
  (`elena.vance@medistock.ai`), so judges land directly on the dashboard.
  It still uses a real JWT and all RBAC rules still apply.
- To require real credentials again, set `ALLOW_DEMO_LOGIN=false` and restore a
  login screen.
- Then **rotate** credentials (or set `SEED_ON_STARTUP=0`) before any real-world
  use — the demo accounts are public by design.

> **Updating an already-deployed instance:** the seed is idempotent and won't
> change existing users. `ENSURE_DEMO_PASSWORD=1` (set in `render.yaml`) makes
> the backend re-align the four demo accounts to `DEMO_USER_PASSWORD` on every
> boot, so an existing database picks up the new password on the next deploy.
> Remove it once you provision real accounts.

### Verify from outside
```bash
curl -s -o /dev/null -w "anon: %{http_code}\n"  https://<api>.onrender.com/api/v1/dashboard/summary   # 401
curl -s -o /dev/null -w "devtoken: %{http_code}\n" -X POST https://<api>.onrender.com/api/v1/auth/dev-token   # 403
curl -s -o /dev/null -w "spa: %{http_code}\n"   https://<web>.onrender.com                            # 200
```

### Render caveats
- Free web services **sleep after inactivity** (first request is slow).
- Render's **free Postgres is time-limited**; use a paid plan for anything
  beyond a demo.
- The API is publicly reachable (it is an API); every data route still requires
  JWT auth and RBAC. `/internal/*` is blocked at the web edge.
- TLS is automatic (`*.onrender.com`).

### AWS equivalent (if you prefer AWS)
Use **App Runner** (one service per Dockerfile) + **RDS Postgres**:
- Build/push both images to ECR; create two App Runner services with `PORT=8000`/`80`.
- RDS Postgres in a private subnet; set `DATABASE_URL` from the RDS endpoint.
- Set the same env vars (`ENV=production`, strong secrets, `CORS_ORIGINS`,
  `BACKEND_SCHEME`/`BACKEND_HOSTPORT`) via App Runner environment configuration /
  Secrets Manager.
- Put an ALB or CloudFront in front for a custom domain + TLS.
