from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import ActivityEvent, Alert, Facility
from app.services.intelligence_service import get_dashboard_summary, get_forecast
from app.services.inventory_service import list_batches

router = APIRouter(prefix="/api/v1", tags=["dashboard"], dependencies=[Depends(get_current_user)])


@router.get("/dashboard/summary")
def dashboard_summary(
    db: Annotated[Session, Depends(get_db)],
    facility: str | None = Query(default=None),
) -> dict:
    return get_dashboard_summary(db, facility_name=facility)


@router.get("/forecasts")
def demand_forecast(
    db: Annotated[Session, Depends(get_db)],
    facility: str | None = Query(default=None),
    medicine: str | None = Query(default=None),
    horizon: str = Query(default="30D", pattern="^(7D|30D|90D)$"),
) -> dict:
    return get_forecast(db, facility_name=facility, medicine_name=medicine, horizon_key=horizon)


@router.get("/alerts")
def list_alerts(
    db: Annotated[Session, Depends(get_db)],
    include_dismissed: bool = Query(default=False),
) -> list[dict]:
    stmt = select(Alert).order_by(Alert.id.asc())
    if not include_dismissed:
        stmt = stmt.where(Alert.is_dismissed.is_(False))
    rows = list(db.scalars(stmt).all())
    return [
        {
            "id": a.id,
            "severity": a.severity,
            "category": a.category,
            "title": a.title,
            "message": a.message,
            "facility_name": a.facility_name,
            "batch_code": a.batch_code,
            "is_dismissed": a.is_dismissed,
        }
        for a in rows
    ]


@router.patch("/alerts/{alert_id}/dismiss")
def dismiss_alert(alert_id: int, db: Annotated[Session, Depends(get_db)]) -> dict:
    alert = db.scalar(select(Alert).where(Alert.id == alert_id))
    if alert is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    alert.is_dismissed = True
    db.commit()
    return {"id": alert.id, "is_dismissed": True}


@router.get("/activity")
def list_activity(db: Annotated[Session, Depends(get_db)], limit: int = Query(default=20, ge=1, le=100)) -> list[dict]:
    rows = list(db.scalars(select(ActivityEvent).order_by(ActivityEvent.id.desc()).limit(limit)).all())
    return [
        {
            "id": ev.id,
            "actor_name": ev.actor_name,
            "action_type": ev.action_type,
            "summary": ev.summary,
            "facility_name": ev.facility_name,
            "created_at": ev.created_at.isoformat(),
        }
        for ev in rows
    ]


@router.get("/search")
def global_search(
    db: Annotated[Session, Depends(get_db)],
    q: str = Query(min_length=1, max_length=120),
) -> dict:
    query = q.strip().lower()
    batches = [b.model_dump() for b in list_batches(db, search=query)]
    facilities = [
        {"id": f.id, "name": f.name, "type": f.facility_type, "status": f.status}
        for f in db.scalars(select(Facility)).all()
        if query in f.name.lower() or query in f.facility_type.lower()
    ]
    alerts = [
        {"id": a.id, "title": a.title, "severity": a.severity, "batch_code": a.batch_code}
        for a in db.scalars(select(Alert).where(Alert.is_dismissed.is_(False))).all()
        if query in a.title.lower() or query in a.message.lower()
    ]
    return {"batches": batches, "facilities": facilities, "alerts": alerts}
