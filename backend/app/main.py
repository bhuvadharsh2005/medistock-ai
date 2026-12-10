from __future__ import annotations

import json
import logging
import time
import uuid
from collections import defaultdict

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.routes import auth, dashboard, facilities, intelligence, inventory, operations

logger = logging.getLogger("medistock")
logging.basicConfig(level=logging.INFO, format="%(message)s")

settings = get_settings()
settings.validate_production_secrets()

_RATE_BUCKETS: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT_MAX = 60
RATE_LIMIT_WINDOW_SEC = 60.0

app = FastAPI(
    title="MediStock AI API",
    version="1.0.0",
    description="Healthcare supply chain intelligence, ledger, and decision-support API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_logging_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    request.state.request_id = request_id

    if request.url.path.startswith(("/api/v1/auth/", "/internal/")):
        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        bucket = [t for t in _RATE_BUCKETS[client_ip] if now - t < RATE_LIMIT_WINDOW_SEC]
        if len(bucket) >= RATE_LIMIT_MAX:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded. Try again shortly."})
        bucket.append(now)
        _RATE_BUCKETS[client_ip] = bucket

    response = await call_next(request)
    logger.info(
        json.dumps(
            {
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status": response.status_code,
            }
        )
    )
    response.headers["X-Request-Id"] = request_id
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, _exc: Exception):
    req_id = getattr(request.state, "request_id", "unknown")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "request_id": req_id},
    )


@app.get("/health", tags=["system"])
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok", "service": "medistock-ai-backend", "database": "ok"}


app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(inventory.router)
app.include_router(facilities.router)
app.include_router(intelligence.router)
app.include_router(operations.router)
