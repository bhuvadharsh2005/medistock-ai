from __future__ import annotations

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.domain.inventory import apply_restock, classify_batch_status, display_days_of_cover
from app.models import (
    ActivityEvent,
    Facility,
    Medicine,
    MedicineBatch,
    StockMovement,
    Supplier,
    TherapeuticCategory,
    User,
)
from app.schemas import BatchCreate, BatchOut


def _serialize_batch(batch: MedicineBatch) -> BatchOut:
    return BatchOut(
        id=batch.id,
        sku=batch.medicine.sku,
        name=batch.medicine.name,
        category=batch.medicine.category.name,
        facility=batch.facility.name,
        batch=batch.batch_code,
        qty=batch.qty_on_hand,
        daily=batch.daily_consumption,
        days_of_cover=display_days_of_cover(batch.qty_on_hand, batch.daily_consumption),
        expiry=batch.expiry_date.strftime("%b %d, %Y"),
        expiry_iso=batch.expiry_date,
        status=batch.status,
        supplier=batch.medicine.supplier.name,
        lead=batch.lead_time_days,
    )


def list_batches(
    db: Session,
    facility_name: str | None = None,
    status_filter: str | None = None,
    category_filter: str | None = None,
    search: str | None = None,
) -> list[BatchOut]:
    stmt = (
        select(MedicineBatch)
        .options(
            joinedload(MedicineBatch.medicine).joinedload(Medicine.category),
            joinedload(MedicineBatch.medicine).joinedload(Medicine.supplier),
            joinedload(MedicineBatch.facility),
        )
        .where(MedicineBatch.voided_at.is_(None))
        .order_by(MedicineBatch.id.asc())
    )
    rows = list(db.scalars(stmt).all())
    results: list[BatchOut] = []
    for row in rows:
        item = _serialize_batch(row)
        if facility_name and not facility_name.startswith("All ") and item.facility != facility_name:
            continue
        if status_filter and status_filter != "All" and item.status != status_filter:
            continue
        if category_filter and category_filter != "All" and item.category != category_filter:
            continue
        if search:
            q = search.lower()
            if q not in item.name.lower() and q not in item.batch.lower() and q not in item.facility.lower():
                continue
        results.append(item)
    return results


def create_batch(db: Session, payload: BatchCreate, user: User) -> BatchOut:
    settings = get_settings()
    if db.scalar(select(MedicineBatch).where(MedicineBatch.batch_code == payload.batch)):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Batch code '{payload.batch}' already exists",
        )

    facility = db.scalar(select(Facility).where(Facility.name == payload.facility))
    if facility is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unknown facility '{payload.facility}'",
        )

    category = db.scalar(select(TherapeuticCategory).where(TherapeuticCategory.name == payload.category))
    if category is None:
        category = TherapeuticCategory(name=payload.category)
        db.add(category)
        db.flush()

    supplier = db.scalar(select(Supplier).where(Supplier.name == payload.supplier))
    if supplier is None:
        supplier = Supplier(name=payload.supplier, default_lead_days=payload.lead)
        db.add(supplier)
        db.flush()

    medicine = db.scalar(select(Medicine).where(Medicine.name == payload.name))
    if medicine is None:
        next_num = (db.scalar(select(Medicine.id).order_by(Medicine.id.desc()).limit(1)) or 0) + 900
        desired_sku = payload.sku.strip().upper() if payload.sku and payload.sku.strip() else f"MED-{next_num}"
        if db.scalar(select(Medicine).where(Medicine.sku == desired_sku)) is not None:
            desired_sku = f"MED-{next_num}"
        medicine = Medicine(
            sku=desired_sku,
            name=payload.name,
            category_id=category.id,
            supplier_id=supplier.id,
            lead_time_days=payload.lead,
        )
        db.add(medicine)
        db.flush()

    computed_status = classify_batch_status(
        payload.qty, payload.daily, payload.expiry, settings.REFERENCE_DATE
    )
    batch = MedicineBatch(
        batch_code=payload.batch,
        medicine_id=medicine.id,
        facility_id=facility.id,
        qty_on_hand=payload.qty,
        daily_consumption=payload.daily,
        expiry_date=payload.expiry,
        lead_time_days=payload.lead,
        status=computed_status,
    )
    db.add(batch)
    db.flush()

    db.add(
        StockMovement(
            batch_id=batch.id,
            movement_type="receipt",
            qty_delta=payload.qty,
            reference_type="batch_create",
            reference_id=payload.batch,
            note=f"Added new batch {payload.batch} ({payload.qty} units)",
            created_by_id=user.id,
        )
    )
    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="batch_added",
            summary=f"Added {payload.name} ({payload.batch}, {payload.qty} units) at {facility.name}",
            facility_name=facility.name,
        )
    )
    db.commit()
    return list_batches(db, search=payload.batch)[0]


def restock_batch(db: Session, batch_id: int, user: User, add_qty: int = 100) -> BatchOut:
    settings = get_settings()
    batch = db.scalar(
        select(MedicineBatch)
        .options(
            joinedload(MedicineBatch.medicine).joinedload(Medicine.category),
            joinedload(MedicineBatch.medicine).joinedload(Medicine.supplier),
            joinedload(MedicineBatch.facility),
        )
        .where(MedicineBatch.id == batch_id, MedicineBatch.voided_at.is_(None))
    )
    if batch is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")

    new_qty, new_status = apply_restock(
        batch.qty_on_hand,
        batch.daily_consumption,
        batch.expiry_date,
        settings.REFERENCE_DATE,
        batch.status,
        add_qty=add_qty,
    )
    batch.qty_on_hand = new_qty
    batch.status = new_status

    db.add(
        StockMovement(
            batch_id=batch.id,
            movement_type="restock",
            qty_delta=add_qty,
            reference_type="quick_restock",
            reference_id=batch.batch_code,
            note=f"Quick restock +{add_qty} units",
            created_by_id=user.id,
        )
    )
    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="batch_restocked",
            summary=f"Restocked {batch.medicine.name} ({batch.batch_code}) +{add_qty} units -> {new_qty}",
            facility_name=batch.facility.name,
        )
    )
    db.commit()
    db.refresh(batch)
    return _serialize_batch(batch)


def void_batch(db: Session, batch_id: int, user: User) -> dict[str, str | int]:
    batch = db.scalar(
        select(MedicineBatch)
        .options(joinedload(MedicineBatch.medicine), joinedload(MedicineBatch.facility))
        .where(MedicineBatch.id == batch_id, MedicineBatch.voided_at.is_(None))
    )
    if batch is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")

    qty_to_reverse = batch.qty_on_hand
    batch.qty_on_hand = 0
    batch.voided_at = datetime.now(timezone.utc)

    db.add(
        StockMovement(
            batch_id=batch.id,
            movement_type="void",
            qty_delta=-qty_to_reverse,
            reference_type="batch_void",
            reference_id=batch.batch_code,
            note=f"Voided batch {batch.batch_code}",
            created_by_id=user.id,
        )
    )
    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="batch_voided",
            summary=f"Voided batch {batch.batch_code} ({batch.medicine.name}) at {batch.facility.name}",
            facility_name=batch.facility.name,
        )
    )
    db.commit()
    return {"id": batch_id, "status": "voided"}
