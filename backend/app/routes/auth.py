from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.auth import create_access_token, get_current_user, verify_password
from app.config import get_settings
from app.database import get_db
from app.models import ActivityEvent, User, UserPreference
from app.schemas import LoginRequest, PreferencesOut, PreferencesUpdate, TokenResponse, UserProfileOut

router = APIRouter(prefix="/api/v1", tags=["auth"])


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Annotated[Session, Depends(get_db)]) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email.strip().lower(), User.is_active.is_(True)))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(user)
    return TokenResponse(access_token=token, user_name=user.full_name, role=user.role)


@router.post("/auth/dev-token", response_model=TokenResponse)
def issue_dev_token(db: Annotated[Session, Depends(get_db)]) -> TokenResponse:
    settings = get_settings()
    if settings.ENV.lower() != "development" or not settings.ALLOW_DEV_TOKEN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Dev token endpoint is disabled")

    user = db.scalar(select(User).where(User.email == "elena.vance@medistock.ai"))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Seeded user not found")

    token = create_access_token(user)
    return TokenResponse(access_token=token, user_name=user.full_name, role=user.role)


@router.post("/auth/demo-login", response_model=TokenResponse)
def demo_login(db: Annotated[Session, Depends(get_db)]) -> TokenResponse:
    """Password-less demo sign-in for public judge/demo deployments.

    Does not depend on the seeded password, so it keeps working even if the
    database was seeded with an older password. Disable with
    ``ALLOW_DEMO_LOGIN=false``.
    """
    settings = get_settings()
    if not settings.ALLOW_DEMO_LOGIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Demo login is disabled")

    user = db.scalar(
        select(User).where(
            User.email == "elena.vance@medistock.ai",
            User.is_active.is_(True),
        )
    )
    if user is None:
        user = db.scalar(select(User).where(User.is_active.is_(True)).order_by(User.id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No demo user provisioned")

    token = create_access_token(user)
    return TokenResponse(access_token=token, user_name=user.full_name, role=user.role)


@router.get("/me", response_model=UserProfileOut)
def get_me(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> UserProfileOut:
    loaded = db.scalar(select(User).options(joinedload(User.preferences)).where(User.id == user.id))
    if loaded is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    pref = loaded.preferences
    return UserProfileOut(
        id=loaded.id,
        email=loaded.email,
        full_name=loaded.full_name,
        title=loaded.title,
        role=loaded.role,
        role_label=loaded.role_label,
        preferences=PreferencesOut(
            default_scope=pref.default_scope if pref else "All Facilities",
            safety_stock_floor_days=pref.safety_stock_floor_days if pref else 7,
            stockout_alerts_enabled=pref.stockout_alerts_enabled if pref else True,
            expiry_alerts_enabled=pref.expiry_alerts_enabled if pref else True,
            redistribution_alerts_enabled=pref.redistribution_alerts_enabled if pref else True,
        ),
    )


@router.put("/me/preferences", response_model=PreferencesOut)
def update_preferences(
    payload: PreferencesUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> PreferencesOut:
    pref = db.scalar(select(UserPreference).where(UserPreference.user_id == user.id))
    if pref is None:
        pref = UserPreference(user_id=user.id)
        db.add(pref)

    pref.default_scope = payload.default_scope
    pref.safety_stock_floor_days = payload.safety_stock_floor_days
    pref.stockout_alerts_enabled = payload.stockout_alerts_enabled
    pref.expiry_alerts_enabled = payload.expiry_alerts_enabled
    pref.redistribution_alerts_enabled = payload.redistribution_alerts_enabled

    db.add(
        ActivityEvent(
            actor_name=user.full_name,
            action_type="preferences_updated",
            summary=f"Updated safety stock floor to {payload.safety_stock_floor_days} days and scope to {payload.default_scope}",
            facility_name="Settings",
        )
    )
    db.commit()
    return PreferencesOut(
        default_scope=pref.default_scope,
        safety_stock_floor_days=pref.safety_stock_floor_days,
        stockout_alerts_enabled=pref.stockout_alerts_enabled,
        expiry_alerts_enabled=pref.expiry_alerts_enabled,
        redistribution_alerts_enabled=pref.redistribution_alerts_enabled,
    )
