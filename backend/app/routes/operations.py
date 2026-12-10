from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, verify_internal_job_secret
from app.database import get_db
from app.models import SupportTicket, User
from app.schemas import SupportTicketCreate, SupportTicketOut
from app.services.intelligence_service import recompute_all_intelligence
from app.services.report_service import generate_report_bytes

router = APIRouter(tags=["operations"])


@router.get("/api/v1/reports/{slug}", dependencies=[Depends(get_current_user)])
def download_report(
    slug: str,
    db: Annotated[Session, Depends(get_db)],
    export_format: str = Query(default="pdf", alias="format", pattern="^(csv|pdf)$"),
    facility: str = Query(default="All Facilities"),
    period: str = Query(default="30d"),
) -> Response:
    content, media_type, filename = generate_report_bytes(
        db, slug=slug, export_format=export_format, facility_scope=facility, period_label=period
    )
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/api/v1/support-tickets", response_model=SupportTicketOut, status_code=status.HTTP_201_CREATED)
def create_support_ticket(
    payload: SupportTicketCreate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SupportTicketOut:
    ticket = SupportTicket(
        user_id=user.id,
        subject=payload.subject,
        message=payload.message,
        contact_channel=payload.contact_channel,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return SupportTicketOut(
        id=ticket.id,
        subject=ticket.subject,
        status=ticket.status,
        created_at=ticket.created_at,
    )


@router.post("/internal/jobs/{job_name}", dependencies=[Depends(verify_internal_job_secret)])
def run_internal_job(job_name: str, db: Annotated[Session, Depends(get_db)]) -> dict:
    if job_name != "recompute":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Unknown job '{job_name}'")
    return recompute_all_intelligence(db)
