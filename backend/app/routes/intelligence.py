from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_role
from app.database import get_db
from app.models import User
from app.schemas import AssistantQueryRequest, TransferDecisionRequest
from app.services.intelligence_service import (
    approve_procurement_line,
    decide_transfer_proposal,
    get_expiry_assessments,
    get_risk_assessments,
    get_safety_floor_days,
    list_procurement_lines,
    list_transfer_proposals,
    run_procurement_recommendations,
)
from app.services.inventory_service import list_batches

router = APIRouter(prefix="/api/v1", tags=["intelligence"], dependencies=[Depends(get_current_user)])


@router.get("/risks")
def read_risks(
    db: Annotated[Session, Depends(get_db)],
    facility: str | None = Query(default=None),
    horizon_days: int = Query(default=14, ge=1, le=90),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> list[dict]:
    rows = get_risk_assessments(db, facility_name=facility, horizon_days=horizon_days)
    return rows[offset : offset + limit]


@router.get("/expiry")
def read_expiry(
    db: Annotated[Session, Depends(get_db)],
    facility: str | None = Query(default=None),
    window_days: int = Query(default=90, ge=7, le=365),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> list[dict]:
    rows = get_expiry_assessments(db, facility_name=facility, window_days=window_days)
    return rows[offset : offset + limit]


@router.get("/transfers/proposals")
def read_proposals(db: Annotated[Session, Depends(get_db)]) -> list[dict]:
    return list_transfer_proposals(db)


@router.post("/transfers/proposals/{proposal_id}/decision")
def post_proposal_decision(
    proposal_id: int,
    payload: TransferDecisionRequest,
    user: Annotated[User, Depends(require_role("approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    return decide_transfer_proposal(db, proposal_id, payload.decision, user, payload.comment)


@router.get("/procurement/lines")
def read_procurement_lines(db: Annotated[Session, Depends(get_db)]) -> list[dict]:
    return list_procurement_lines(db)


@router.post("/procurement/run")
def trigger_procurement_run(
    user: Annotated[User, Depends(require_role("operator", "approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[dict]:
    return run_procurement_recommendations(db, user)


@router.post("/procurement/lines/{line_id}/approve")
def post_approve_procurement(
    line_id: int,
    user: Annotated[User, Depends(require_role("approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    return approve_procurement_line(db, line_id, user)


@router.get("/decisions")
def read_ai_decisions(db: Annotated[Session, Depends(get_db)]) -> dict:
    floor_days = get_safety_floor_days(db)
    proposals = list_transfer_proposals(db)
    risks = get_risk_assessments(db, horizon_days=14)
    return {
        "safety_floor_days": floor_days,
        "ranked_decisions": [
            {
                "id": p["id"],
                "title": f"{p['medicine']} ({p['donor_facility']} -> {p['receiver_facility']})",
                "risk_tag": p["risk_tag"],
                "recommended_qty": p["recommended_qty"],
                "explanation": f"{p['expected_benefit']} (Configured safety floor: {floor_days} days.)",
                "status": p["status"],
            }
            for p in proposals
        ],
        "top_risks": risks[:3],
    }


@router.post("/assistant/query")
def query_assistant(
    payload: AssistantQueryRequest,
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    q = payload.query.strip().lower()
    batches = list_batches(db)
    matched = [
        b
        for b in batches
        if q in b.name.lower() or q in b.batch.lower() or q in b.sku.lower() or q in b.facility.lower()
    ]
    if matched:
        b = matched[0]
        return {
            "answer": (
                f"{b.name} ({b.sku} · Batch {b.batch}) at {b.facility}: {b.qty} units on hand "
                f"({b.daily}/day, {b.days_of_cover}d cover). Status: {b.status}, expires {b.expiry}."
            ),
            "citations": [f"Batch {b.batch}", b.facility],
            "link": {"label": f"Open {b.facility} Inventory", "to": f"/inventory?facility={b.facility}"},
        }

    if any(k in q for k in ("stockout", "shortage", "critical", "risk")):
        risks = [r for r in get_risk_assessments(db, horizon_days=30) if r["risk_level"] != "Healthy"]
        top = risks[:2]
        summary = "; ".join(f"{r['medicine']} at {r['facility']} ({int(r['days_left'])}d left)" for r in top)
        return {
            "answer": f"Found {len(risks)} stockout risk item(s) in the live database. Top priorities: {summary or 'None'}.",
            "citations": [r["batch_code"] for r in top],
            "link": {"label": "View Stockout Predictions", "to": "/stockout-predictions"},
        }

    if any(k in q for k in ("expiry", "expire", "fefo", "waste")):
        exp = get_expiry_assessments(db, window_days=30)
        surplus = sum(e["surplus_units"] for e in exp)
        first = exp[0] if exp else None
        detail = f" Nearest: {first['medicine']} ({first['batch_code']}) expires in {first['days_to_expiry']}d." if first else ""
        return {
            "answer": f"Expiry Intelligence shows {len(exp)} batch(es) expiring within 30 days ({surplus} surplus units).{detail}",
            "citations": [e["batch_code"] for e in exp[:3]],
            "link": {"label": "Open Expiry Intelligence", "to": "/expiry-intelligence"},
        }

    if any(k in q for k in ("transfer", "redistrib", "donor")):
        props = [p for p in list_transfer_proposals(db) if p["status"] == "pending"]
        summary = "; ".join(
            f"{p['recommended_qty']}u {p['medicine']} ({p['donor_facility']} -> {p['receiver_facility']})"
            for p in props[:2]
        )
        return {
            "answer": f"There are {len(props)} pending transfer proposal(s): {summary or 'None'}.",
            "citations": [p["proposal_code"] for p in props[:2]],
            "link": {"label": "Review Transfer Proposals", "to": "/smart-redistribution"},
        }

    if any(k in q for k in ("procure", "order", "reorder", "formula")):
        lines = list_procurement_lines(db)
        total_u = sum(l["orderQty"] for l in lines)
        return {
            "answer": f"Procurement has {len(lines)} active line(s) totaling {total_u} recommended units using Order = 30d Demand + Safety − Stock − Pending Transfers.",
            "citations": [l["medicine"] for l in lines[:3]],
            "link": {"label": "Open Procurement Planning", "to": "/procurement"},
        }

    return {
        "answer": (
            f"Live database status: {len(batches)} active batches tracked. Ask about a medicine/batch (e.g. Insulin, Ceftriaxone), "
            "stockout risks, FEFO expiry, pending transfers, or procurement orders."
        ),
        "citations": ["Live SQLite/SQLAlchemy Inventory"],
        "link": {"label": "Open Inventory", "to": "/inventory"},
    }
