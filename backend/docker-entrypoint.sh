#!/bin/sh
set -eu

echo "[entrypoint] Waiting for the database to accept connections..."
python - <<'PY'
import os
import sys
import time

from sqlalchemy import create_engine, text

url = os.environ.get("DATABASE_URL")
if not url:
    sys.exit("DATABASE_URL is not set")

# Match app.config normalization so psycopg 3 is always used.
if url.startswith("postgres://"):
    url = "postgresql+psycopg://" + url[len("postgres://"):]
elif url.startswith("postgresql://"):
    url = "postgresql+psycopg://" + url[len("postgresql://"):]

last_error = None
for attempt in range(1, 61):
    try:
        engine = create_engine(url, pool_pre_ping=True)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print(f"[entrypoint] Database ready (attempt {attempt}).")
        break
    except Exception as exc:  # noqa: BLE001 - retry any connection error
        last_error = exc
        print(f"[entrypoint] Database not ready ({attempt}/60): {exc}")
        time.sleep(2)
else:
    sys.exit(f"Database did not become ready: {last_error}")
PY

echo "[entrypoint] Applying Alembic migrations..."
alembic upgrade head

if [ "${SEED_ON_STARTUP:-0}" = "1" ]; then
    echo "[entrypoint] Seeding demo data (idempotent)..."
    python -m app.seed
fi

echo "[entrypoint] Starting API server on 0.0.0.0:${PORT:-8000}"
exec uvicorn app.main:app \
    --host 0.0.0.0 \
    --port "${PORT:-8000}" \
    --proxy-headers \
    --forwarded-allow-ips="*"
