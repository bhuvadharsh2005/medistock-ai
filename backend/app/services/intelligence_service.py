from __future__ import annotations

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.domain import (
    assess_batch_expiry,
    assess_batch_risk,
    calculate_order_quantity,
    classify_batch_status,
    generate_demand_forecast,
)
from app.models import (
    ActivityEvent,
    Alert,
    ConsumptionDaily,
    ExpiryAssessment,
    Facility,
    ForecastPoint,
    ForecastRun,
    Medicine,
    MedicineBatch,
    ProcurementLine,
    ProcurementRun,
    PurchaseOrder,
    RiskAssessment,
    StockMovement,
    TransferDecision,
    TransferProposal,
    User,
    UserPreference,
)


def _active_batches(db: Session, facility_name: str | None = None) -> list[MedicineBatch]:
    stmt = (
        select(MedicineBatch)
        .options(
            joinedload(MedicineBatch.medicine).joinedload(Medicine.category),
            joinedload(MedicineBatch.medicine).joinedload(Medicine.supplier),
            joinedload(MedicineBatch.facility),
        )
        .where(MedicineBatch.voided_at.is_(None))
    )
    rows = list(db.scalars(stmt).all())
    if facility_name and not facility_name.startswith("All "):
        rows = [r for r in rows if r.facility.name == facility_name]
    return rows


def get_safety_floor_days(db: Session, user_id: int | None = None) -> int:
    stmt = select(UserPreference)
    if user_id is not None:
        stmt = stmt.where(UserPreference.user_id == user_id)
    pref = db.scalar(stmt.limit(1))
    return pref.safety_stock_floor_days if pref else 7


def get_dashboard_summary(db: Session, facility_name: str | None = None) -> dict:
    settings = get_settings()
    ref_date = settings.REFERENCE_DATE
    batches = _active_batches(db, facility_name)

    fac_count = (
        1
        if facility_name and not facility_name.startswith("All ")
        else len(list(db.scalars(select(Facility.id)).all()))
    )
    tracked_medicines = len({b.medicine_id for b in batches})

    status_counts = {"Healthy": 0, "Low Stock": 0, "Near Expiry": 0, "Critical": 0}
    stockout_risks = 0
    critical_risks = 0
    near_expiry_batches = 0
    near_expiry_units = 0

    for b in batches:
        status_counts[b.status] = status_counts.get(b.status, 0) + 1
        risk = assess_batch_risk(b.qty_on_hand, b.daily_consumption, b.lead_time_days, ref_date)
        if risk["risk_level"] in ("Critical", "High", "Medium"):
            stockout_risks += 1
        if risk["risk_level"] == "Critical":
            critical_risks += 1
        exp = assess_batch_expiry(b.qty_on_hand, b.daily_consumption, b.expiry_date, ref_date)
        if exp["days_to_expiry"] <= 30:
            near_expiry_batches += 1
            near_expiry_units += exp["surplus_units"] or b.qty_on_hand

    total_batches = max(1, len(batches))
    health_pct = {
        "healthy": round((status_counts["Healthy"] / total_batches) * 100),
        "low_stock": round((status_counts["Low Stock"] / total_batches) * 100),
        "near_expiry": round((status_counts["Near Expiry"] / total_batches) * 100),
        "critical": round((status_counts["Critical"] / total_batches) * 100),
    }

    pending_proposals = list(
        db.scalars(select(TransferProposal).where(TransferProposal.status == "pending")).all()
    )
    ai_savings_usd = sum(p.recommended_qty * 42 for p in pending_proposals) + near_expiry_units * 19

    unread_alerts = len(list(db.scalars(select(Alert.id).where(Alert.is_dismissed.is_(False))).all()))

    return {
        "reference_date": ref_date.isoformat(),
        "facility_scope": facility_name or f"All {fac_count} Facilities",
        "total_facilities": fac_count,
        "medicines_tracked": tracked_medicines,
        "total_batches": len(batches),
        "stockout_risks": stockout_risks,
        "critical_risks": critical_risks,
        "near_expiry_batches": near_expiry_batches,
        "near_expiry_units": near_expiry_units,
        "ai_savings_usd": ai_savings_usd,
        "unread_alerts": unread_alerts,
        "health_breakdown": health_pct,
        "status_counts": status_counts,
    }


def get_forecast(
    db: Session,
    facility_name: str | None = None,
    medicine_name: str | None = None,
    horizon_key: str = "30D",
) -> dict:
    fac_id = None
    if facility_name and not facility_name.startswith("All "):
        fac = db.scalar(select(Facility).where(Facility.name == facility_name))
        if fac:
            fac_id = fac.id

    med_id = None
    if medicine_name and not medicine_name.startswith("All "):
        med = db.scalar(select(Medicine).where(Medicine.name == medicine_name))
        if med:
            med_id = med.id

    stmt = select(ConsumptionDaily.consumption_date, ConsumptionDaily.units_consumed)
    if fac_id is not None:
        stmt = stmt.where(ConsumptionDaily.facility_id == fac_id)
    if med_id is not None:
        stmt = stmt.where(ConsumptionDaily.medicine_id == med_id)
    stmt = stmt.order_by(ConsumptionDaily.consumption_date.asc())

    rows = [(r[0], r[1]) for r in db.execute(stmt).all()]

    batches = _active_batches(db, facility_name)
    if med_id is not None:
        batches = [b for b in batches if b.medicine_id == med_id]
    current_inv = sum(b.qty_on_hand for b in batches)

    forecast = generate_demand_forecast(rows, horizon_key=horizon_key, current_inventory=current_inv)
    return forecast


def get_risk_assessments(db: Session, facility_name: str | None = None, horizon_days: int = 14) -> list[dict]:
    settings = get_settings()
    ref_date = settings.REFERENCE_DATE
    batches = _active_batches(db, facility_name)
    items: list[dict] = []
    for b in batches:
        risk = assess_batch_risk(b.qty_on_hand, b.daily_consumption, b.lead_time_days, ref_date)
        if risk["days_left"] <= horizon_days or risk["risk_level"] in ("Critical", "High", "Medium"):
            items.append(
                {
                    "batch_id": b.id,
                    "batch_code": b.batch_code,
                    "medicine": b.medicine.name,
                    "facility": b.facility.name,
                    "current_stock": b.qty_on_hand,
                    "daily_use": b.daily_consumption,
                    "days_left": risk["days_left"],
                    "lead_time": b.lead_time_days,
                    "stockout_date": risk["stockout_date"].strftime("%b %d, %Y"),
                    "risk_level": risk["risk_level"],
                    "explanation": risk["explanation"],
                }
            )
    order = {"Critical": 0, "High": 1, "Medium": 2, "Healthy": 3}
    items.sort(key=lambda x: (order.get(x["risk_level"], 9), x["days_left"]))
    return items


def get_expiry_assessments(db: Session, facility_name: str | None = None, window_days: int = 90) -> list[dict]:
    settings = get_settings()
    ref_date = settings.REFERENCE_DATE
    batches = _active_batches(db, facility_name)
    items: list[dict] = []
    for b in batches:
        exp = assess_batch_expiry(b.qty_on_hand, b.daily_consumption, b.expiry_date, ref_date)
        if exp["days_to_expiry"] <= window_days:
            items.append(
                {
                    "batch_id": b.id,
                    "batch_code": b.batch_code,
                    "medicine": b.medicine.name,
                    "facility": b.facility.name,
                    "qty_on_hand": b.qty_on_hand,
                    "daily_use": b.daily_consumption,
                    "expiry": b.expiry_date.strftime("%b %d, %Y"),
                    "days_to_expiry": exp["days_to_expiry"],
                    "expected_use_before_expiry": exp["expected_use_before_expiry"],
                    "surplus_units": exp["surplus_units"],
                    "window_bucket": exp["window_bucket"],
                    "recommended_action": exp["recommended_action"],
                }
            )
    items.sort(key=lambda x: x["days_to_expiry"])
    return items


def list_transfer_proposals(db: Session) -> list[dict]:
    floor_days = get_safety_floor_days(db)
    rows = list(
        db.scalars(
            select(TransferProposal)
            .options(
                joinedload(TransferProposal.medicine),
                joinedload(TransferProposal.donor_facility),
                joinedload(TransferProposal.receiver_facility),
            )
            .order_by(TransferProposal.id.asc())
        ).all()
    )
    return [
        {
            "id": p.id,
            "proposal_code": p.proposal_code,
            "medicine": p.medicine.name,
            "donor_facility": p.donor_facility.name,
            "receiver_facility": p.receiver_facility.name,
            "transferable_stock": p.transferable_stock,
            "recommended_qty": p.recommended_qty,
            "transit_minutes": p.transit_minutes,
            "risk_tag": p.risk_tag,
            "expected_benefit": p.expected_benefit,
            "safety_floor_days_used": floor_days,
            "status": p.status,
        }
        for p in rows
    ]


def decide_transfer_proposal(
    db: Session, proposal_id: int, decision: str, user: User, comment: str | None = None
) -> dict:
    settings = get_settings()
    proposal = db.scalar(
        select(TransferProposal)
        .options(
            joinedload(TransferProposal.medicine),
            joinedload(TransferProposal.donor_facility),
            joinedload(TransferProposal.receiver_facility),
        )
        .where(TransferProposal.id == proposal_id)
    )
    if proposal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transfer proposal not found")
    if proposal.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Proposal {proposal.proposal_code} has already been {proposal.status}",
        )

    floor_days = get_safety_floor_days(db, user.id)
    proposal.safety_floor_days_used = floor_days
    proposal.status = decision
    db.add(
        TransferDecision(
            proposal_id=proposal.id,
            decision=decision,
            decided_by_id=user.id,
            comment=comment,
        )
    )

    if decision == "approved":
        donor_batch = db.scalar(select(MedicineBatch).where(MedicineBatch.id == proposal.donor_batch_id))
        if donor_batch is None or donor_batch.qty_on_hand < proposal.recommended_qty:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Insufficient donor stock for approved transfer",
            )
        donor_batch.qty_on_hand -= proposal.recommended_qty
        donor_batch.status = classify_batch_status(
            donor_batch.qty_on_hand, donor_batch.daily_consumption, donor_batch.expiry_date, settings.REFERENCE_DATE
        )
        db.add(
            StockMovement(
                batch_id=donor_batch.id,
                movement_type="transfer_out",
                qty_delta=-proposal.recommended_qty,
                reference_type="transfer_proposal",
                reference_id=proposal.proposal_code,
                note=f"Approved transfer to {proposal.receiver_facility.name}",
                created_by_id=user.id,
            )
        )

        recv_batch = db.scalar(
            select(MedicineBatch).where(
                MedicineBatch.facility_id == proposal.receiver_facility_id,
                MedicineBatch.medicine_id == proposal.medicine_id,
                MedicineBatch.voided_at.is_(None),
            )
        )
        if recv_batch is not None:
            recv_batch.qty_on_hand += proposal.recommended_qty
            recv_batch.status = classify_batch_status(
                recv_batch.qty_on_hand, recv_batch.daily_consumption, recv_batch.expiry_date, settings.REFERENCE_DATE
            )
            db.add(
                StockMovement(
                    batch_id=recv_batch.id,
                    movement_type="transfer_in",
                    qty_delta=proposal.recommended_qty,
                    reference_type="transfer_proposal",
                    reference_id=proposal.proposal_code,
                    note=f"Received transfer from {proposal.donor_facility.name}",
                    created_by_id=user.id,
                )
            )

    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type=f"transfer_{decision}",
            summary=(
                f"{decision.capitalize()} {proposal.proposal_code}: {proposal.recommended_qty}u "
                f"{proposal.medicine.name} ({proposal.donor_facility.name} -> {proposal.receiver_facility.name})"
            ),
            facility_name=proposal.receiver_facility.name,
        )
    )
    db.commit()
    return {"id": proposal.id, "proposal_code": proposal.proposal_code, "status": proposal.status}


def list_procurement_lines(db: Session) -> list[dict]:
    latest_run = db.scalar(select(ProcurementRun).order_by(ProcurementRun.id.desc()).limit(1))
    if latest_run is None:
        return []
    rows = list(
        db.scalars(
            select(ProcurementLine)
            .options(joinedload(ProcurementLine.medicine), joinedload(ProcurementLine.facility))
            .where(ProcurementLine.run_id == latest_run.id)
            .order_by(ProcurementLine.id.asc())
        ).all()
    )
    return [
        {
            "id": l.id,
            "medicine": l.medicine.name,
            "facility": l.facility.name,
            "stock": l.current_stock,
            "demand30d": l.demand_30d,
            "safety": l.safety_stock,
            "reorderPt": l.reorder_point,
            "transferCredit": l.transfer_credit,
            "orderQty": l.order_qty,
            "priority": l.priority,
            "status": l.status,
        }
        for l in rows
    ]


def run_procurement_recommendations(db: Session, user: User) -> list[dict]:
    floor_days = get_safety_floor_days(db, user.id)
    run = ProcurementRun(triggered_by_id=user.id, safety_floor_days=floor_days)
    db.add(run)
    db.flush()

    pending_credits: dict[tuple[int, int], int] = {}
    for prop in db.scalars(select(TransferProposal).where(TransferProposal.status == "pending")).all():
        key = (prop.receiver_facility_id, prop.medicine_id)
        pending_credits[key] = pending_credits.get(key, 0) + prop.recommended_qty

    batches = _active_batches(db)
    created_count = 0
    for b in batches:
        if b.status in ("Critical", "Low Stock"):
            demand_30d = b.daily_consumption * 30
            safety_stock = b.daily_consumption * floor_days
            reorder_pt = b.daily_consumption * (b.lead_time_days + floor_days)
            credit = pending_credits.get((b.facility_id, b.medicine_id), 0)
            order_qty = calculate_order_quantity(demand_30d, safety_stock, b.qty_on_hand, credit)
            if order_qty > 0:
                prio = "Urgent" if b.status == "Critical" else ("High" if b.qty_on_hand / max(1, b.daily_consumption) <= 6 else "Standard")
                db.add(
                    ProcurementLine(
                        run_id=run.id,
                        medicine_id=b.medicine_id,
                        facility_id=b.facility_id,
                        current_stock=b.qty_on_hand,
                        demand_30d=demand_30d,
                        safety_stock=safety_stock,
                        reorder_point=reorder_pt,
                        transfer_credit=credit,
                        order_qty=order_qty,
                        priority=prio,
                        status="pending",
                    )
                )
                created_count += 1

    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="procurement_run",
            summary=f"Generated {created_count} procurement recommendations using {floor_days}-day safety floor",
            facility_name="Network",
        )
    )
    db.commit()
    return list_procurement_lines(db)


def approve_procurement_line(db: Session, line_id: int, user: User) -> dict:
    line = db.scalar(
        select(ProcurementLine)
        .options(joinedload(ProcurementLine.medicine), joinedload(ProcurementLine.facility))
        .where(ProcurementLine.id == line_id)
    )
    if line is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Procurement line not found")
    if line.status != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Procurement line already approved")

    line.status = "approved"
    po_number = f"PO-2026-{1000 + line.id}"
    db.add(PurchaseOrder(po_number=po_number, line_id=line.id, approved_by_id=user.id))
    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="po_approved",
            summary=f"Approved {po_number} for {line.order_qty}u {line.medicine.name} ({line.facility.name})",
            facility_name=line.facility.name,
        )
    )
    db.commit()
    return {"id": line.id, "po_number": po_number, "status": "approved"}


def recompute_all_intelligence(db: Session) -> dict[str, int]:
    """Recompute risk & expiry assessments across all active batches (used by nightly job)."""
    settings = get_settings()
    ref_date = settings.REFERENCE_DATE
    batches = _active_batches(db)
    risk_count = 0
    expiry_count = 0
    for b in batches:
        r = assess_batch_risk(b.qty_on_hand, b.daily_consumption, b.lead_time_days, ref_date)
        db.add(
            RiskAssessment(
                batch_id=b.id,
                days_left=r["days_left"],
                lead_time_days=b.lead_time_days,
                stockout_date=r["stockout_date"],
                risk_level=r["risk_level"],
                explanation=r["explanation"],
            )
        )
        risk_count += 1

        e = assess_batch_expiry(b.qty_on_hand, b.daily_consumption, b.expiry_date, ref_date)
        db.add(
            ExpiryAssessment(
                batch_id=b.id,
                days_to_expiry=e["days_to_expiry"],
                expected_use_before_expiry=e["expected_use_before_expiry"],
                surplus_units=e["surplus_units"],
                window_bucket=e["window_bucket"],
                recommended_action=e["recommended_action"],
            )
        )
        expiry_count += 1

    db.add(
        ActivityEvent(
            actor_name="MediStock Nightly Job",
            action_type="recompute",
            summary=f"Recomputed {risk_count} risk & {expiry_count} expiry assessments at {datetime.now(timezone.utc).strftime('%H:%M UTC')}",
            facility_name="Network",
        )
    )
    db.commit()
    return {"risk_assessments": risk_count, "expiry_assessments": expiry_count}
