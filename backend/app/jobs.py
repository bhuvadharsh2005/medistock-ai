from __future__ import annotations

from app.database import SessionLocal
from app.services.intelligence_service import recompute_all_intelligence

if __name__ == "__main__":
    with SessionLocal() as db:
        result = recompute_all_intelligence(db)
        print(f"Job recompute complete: {result}")
