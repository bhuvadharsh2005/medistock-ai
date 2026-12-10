from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user, require_role
from app.database import get_db
from app.models import ActivityEvent, Facility, MedicineBatch, Region, TransferCorridor, User
from app.schemas import FacilityCreate, FacilityUpdate

router = APIRouter(prefix="/api/v1", tags=["facilities"], dependencies=[Depends(get_current_user)])


@router.get("/facilities")
def list_facilities(db: Annotated[Session, Depends(get_db)]) -> list[dict]:
    facilities = list(db.scalars(select(Facility).options(joinedload(Facility.region)).order_by(Facility.id.asc())).all())
    batches = list(db.scalars(select(MedicineBatch).where(MedicineBatch.voided_at.is_(None))).all())
    result = []
    for f in facilities:
        fac_batches = [b for b in batches if b.facility_id == f.id]
        total_units = sum(b.qty_on_hand for b in fac_batches)
        healthy = sum(1 for b in fac_batches if b.status == "Healthy")
        health_score = round((healthy / len(fac_batches)) * 100) if fac_batches else 100
        result.append(
            {
                "id": f.id,
                "code": f.code,
                "name": f.name,
                "facility_type": f.facility_type,
                "region": f.region.name,
                "is_hub": f.is_hub,
                "bed_count": f.bed_count,
                "cold_chain_capacity": f.cold_chain_capacity,
                "status": f.status,
                "batch_count": len(fac_batches),
                "total_units": total_units,
                "health_score": health_score,
            }
        )
    return result


@router.post("/facilities", status_code=status.HTTP_201_CREATED)
def create_facility(
    payload: FacilityCreate,
    user: Annotated[User, Depends(require_role("operator", "approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    if db.scalar(select(Facility).where(Facility.name == payload.name)):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail="Facility name already exists")
    region = db.scalar(select(Region).where(Region.name == payload.region))
    if region is None:
        region = Region(name=payload.region)
        db.add(region)
        db.flush()

    next_id = (db.scalar(select(Facility.id).order_by(Facility.id.desc()).limit(1)) or 0) + 1
    fac = Facility(
        code=f"FAC-{next_id:02d}",
        name=payload.name,
        facility_type=payload.facility_type,
        region_id=region.id,
        is_hub=payload.is_hub,
        bed_count=payload.bed_count,
        cold_chain_capacity=payload.cold_chain_capacity,
        status="Operational",
    )
    db.add(fac)
    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="facility_created",
            summary=f"Registered facility {payload.name} ({payload.region})",
            facility_name=payload.name,
        )
    )
    db.commit()
    return {"id": fac.id, "code": fac.code, "name": fac.name, "region": region.name, "status": fac.status}


@router.patch("/facilities/{facility_id}")
def update_facility(
    facility_id: int,
    payload: FacilityUpdate,
    user: Annotated[User, Depends(require_role("operator", "approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    fac = db.scalar(select(Facility).where(Facility.id == facility_id))
    if fac is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Facility not found")
    if payload.facility_type is not None:
        fac.facility_type = payload.facility_type
    if payload.status is not None:
        fac.status = payload.status
    if payload.bed_count is not None:
        fac.bed_count = payload.bed_count
    if payload.cold_chain_capacity is not None:
        fac.cold_chain_capacity = payload.cold_chain_capacity
    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="facility_updated",
            summary=f"Updated facility {fac.name} ({fac.status})",
            facility_name=fac.name,
        )
    )
    db.commit()
    return {"id": fac.id, "name": fac.name, "status": fac.status, "facility_type": fac.facility_type}


@router.get("/topology")
def get_topology(db: Annotated[Session, Depends(get_db)]) -> dict:
    facilities = {f.id: f for f in db.scalars(select(Facility)).all()}
    corridors = list(db.scalars(select(TransferCorridor).where(TransferCorridor.is_active.is_(True))).all())
    return {
        "nodes": [
            {"id": f.id, "name": f.name, "is_hub": f.is_hub, "status": f.status}
            for f in facilities.values()
        ],
        "corridors": [
            {
                "id": c.id,
                "from": facilities[c.from_facility_id].name,
                "to": facilities[c.to_facility_id].name,
                "transit_minutes": c.transit_minutes,
                "cold_chain_enabled": c.cold_chain_enabled,
            }
            for c in corridors
            if c.from_facility_id in facilities and c.to_facility_id in facilities
        ],
    }
