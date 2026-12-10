from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="viewer")  # viewer, operator, approver, admin
    role_label: Mapped[str] = mapped_column(String(120), nullable=False, default="Authorized Transfer Approver")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    preferences: Mapped["UserPreference"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    default_scope: Mapped[str] = mapped_column(String(120), nullable=False, default="All Facilities")
    safety_stock_floor_days: Mapped[int] = mapped_column(Integer, nullable=False, default=7)
    stockout_alerts_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    expiry_alerts_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    redistribution_alerts_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="preferences")


class Region(Base):
    __tablename__ = "regions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)

    facilities: Mapped[list["Facility"]] = relationship(back_populates="region")


class Facility(Base):
    __tablename__ = "facilities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(140), unique=True, nullable=False, index=True)
    facility_type: Mapped[str] = mapped_column(String(60), nullable=False, default="Hospital")
    region_id: Mapped[int] = mapped_column(ForeignKey("regions.id", ondelete="RESTRICT"), nullable=False)
    is_hub: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    bed_count: Mapped[int] = mapped_column(Integer, nullable=False, default=120)
    cold_chain_capacity: Mapped[int] = mapped_column(Integer, nullable=False, default=2000)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="Operational")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    region: Mapped["Region"] = relationship(back_populates="facilities")


class TransferCorridor(Base):
    __tablename__ = "transfer_corridors"
    __table_args__ = (UniqueConstraint("from_facility_id", "to_facility_id", name="uq_corridor_pair"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    from_facility_id: Mapped[int] = mapped_column(ForeignKey("facilities.id", ondelete="CASCADE"), nullable=False)
    to_facility_id: Mapped[int] = mapped_column(ForeignKey("facilities.id", ondelete="CASCADE"), nullable=False)
    transit_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=20)
    cold_chain_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class TherapeuticCategory(Base):
    __tablename__ = "therapeutic_categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)


class Supplier(Base):
    __tablename__ = "suppliers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    default_lead_days: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    reliability_score: Mapped[int] = mapped_column(Integer, nullable=False, default=96)


class Medicine(Base):
    __tablename__ = "medicines"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    sku: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("therapeutic_categories.id", ondelete="RESTRICT"), nullable=False)
    supplier_id: Mapped[int] = mapped_column(ForeignKey("suppliers.id", ondelete="RESTRICT"), nullable=False)
    unit_label: Mapped[str] = mapped_column(String(32), nullable=False, default="units")
    lead_time_days: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    requires_cold_chain: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    unit_cost_usd: Mapped[int] = mapped_column(Integer, nullable=False, default=25)

    category: Mapped["TherapeuticCategory"] = relationship()
    supplier: Mapped["Supplier"] = relationship()
