from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_role
from app.database import get_db
from app.models import User
from app.schemas import BatchCreate, BatchOut
from app.services.inventory_service import create_batch, list_batches, restock_batch, void_batch

router = APIRouter(prefix="/api/v1/batches", tags=["inventory"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[BatchOut])
def get_batches(
    db: Annotated[Session, Depends(get_db)],
    facility: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> list[BatchOut]:
    rows = list_batches(
        db,
        facility_name=facility,
        status_filter=status_filter,
        category_filter=category,
        search=search,
    )
    return rows[offset : offset + limit]


@router.post("", response_model=BatchOut, status_code=status.HTTP_201_CREATED)
def post_batch(
    payload: BatchCreate,
    user: Annotated[User, Depends(require_role("operator", "approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> BatchOut:
    return create_batch(db, payload, user)


@router.post("/{batch_id}/restock", response_model=BatchOut)
def post_restock_batch(
    batch_id: int,
    user: Annotated[User, Depends(require_role("operator", "approver"))],
    db: Annotated[Session, Depends(get_db)],
    amount: int = Query(default=100, ge=1, le=100_000),
) -> BatchOut:
    return restock_batch(db, batch_id, user, add_qty=amount)


@router.delete("/{batch_id}")
def delete_batch(
    batch_id: int,
    user: Annotated[User, Depends(require_role("operator", "approver"))],
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    return void_batch(db, batch_id, user)
