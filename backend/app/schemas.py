from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=4, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_name: str
    role: str


class PreferencesOut(BaseModel):
    default_scope: str
    safety_stock_floor_days: int
    stockout_alerts_enabled: bool
    expiry_alerts_enabled: bool
    redistribution_alerts_enabled: bool


class PreferencesUpdate(BaseModel):
    default_scope: str = Field(min_length=2, max_length=120)
    safety_stock_floor_days: int = Field(ge=1, le=90)
    stockout_alerts_enabled: bool
    expiry_alerts_enabled: bool
    redistribution_alerts_enabled: bool


class UserProfileOut(BaseModel):
    id: int
    email: str
    full_name: str
    title: str
    role: str
    role_label: str
    preferences: PreferencesOut


class BatchCreate(BaseModel):
    sku: str | None = Field(default=None, min_length=2, max_length=40)
    name: str = Field(min_length=2, max_length=160)
    category: str = Field(min_length=2, max_length=80)
    facility: str = Field(min_length=2, max_length=140)
    batch: str = Field(min_length=2, max_length=64)
    qty: int = Field(ge=1, le=1_000_000)
    daily: int = Field(ge=1, le=100_000)
    expiry: date
    supplier: str = Field(min_length=2, max_length=120)
    lead: int = Field(ge=1, le=90, default=5)


class BatchOut(BaseModel):
    id: int
    sku: str
    name: str
    category: str
    facility: str
    batch: str
    qty: int
    daily: int
    days_of_cover: int
    expiry: str
    expiry_iso: date
    status: str
    supplier: str
    lead: int


class FacilityCreate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    facility_type: str = Field(min_length=2, max_length=60, default="Hospital")
    region: str = Field(min_length=2, max_length=80, default="Northeast")
    is_hub: bool = False
    bed_count: int = Field(ge=10, le=5000, default=120)
    cold_chain_capacity: int = Field(ge=100, le=50000, default=2000)


class FacilityUpdate(BaseModel):
    facility_type: str | None = Field(default=None, min_length=2, max_length=60)
    status: Literal["Operational", "At Risk", "Warning"] | None = None
    bed_count: int | None = Field(default=None, ge=10, le=5000)
    cold_chain_capacity: int | None = Field(default=None, ge=100, le=50000)


class TransferDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    comment: str | None = Field(default=None, max_length=255)


class AssistantQueryRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)


class SupportTicketCreate(BaseModel):
    subject: str = Field(min_length=3, max_length=160)
    message: str = Field(min_length=5, max_length=2000)
    contact_channel: Literal["in_app", "email", "whatsapp"] = "in_app"


class SupportTicketOut(BaseModel):
    id: int
    subject: str
    status: str
    created_at: datetime
