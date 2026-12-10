from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.master import utcnow


class ConsumptionDaily(Base):
    __tablename__ = "consumption_daily"
    __table_args__ = (
        UniqueConstraint("facility_id", "medicine_id", "consumption_date", name="uq_consumption_day"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    facility_id: Mapped[int] = mapped_column(ForeignKey("facilities.id", ondelete="CASCADE"), nullable=False, index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id", ondelete="CASCADE"), nullable=False, index=True)
    consumption_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    units_consumed: Mapped[int] = mapped_column(Integer, nullable=False)


class ForecastRun(Base):
    __tablename__ = "forecast_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    facility_id: Mapped[int | None] = mapped_column(ForeignKey("facilities.id", ondelete="CASCADE"), nullable=True)
    medicine_id: Mapped[int | None] = mapped_column(ForeignKey("medicines.id", ondelete="CASCADE"), nullable=True)
    horizon_key: Mapped[str] = mapped_column(String(16), nullable=False)  # 7D, 30D, 90D
    model_name: Mapped[str] = mapped_column(String(80), nullable=False, default="RidgeLagForecaster")
    threshold_units: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    points: Mapped[list["ForecastPoint"]] = relationship(
        back_populates="run", cascade="all, delete-orphan", order_by="ForecastPoint.point_index"
    )


class ForecastPoint(Base):
    __tablename__ = "forecast_points"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    run_id: Mapped[int] = mapped_column(ForeignKey("forecast_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    point_index: Mapped[int] = mapped_column(Integer, nullable=False)
    period_label: Mapped[str] = mapped_column(String(32), nullable=False)
    historical: Mapped[int | None] = mapped_column(Integer, nullable=True)
    predicted: Mapped[int | None] = mapped_column(Integer, nullable=True)
    threshold: Mapped[int] = mapped_column(Integer, nullable=False)
    inventory: Mapped[int | None] = mapped_column(Integer, nullable=True)

    run: Mapped["ForecastRun"] = relationship(back_populates="points")


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id", ondelete="CASCADE"), nullable=False, index=True)
    days_left: Mapped[float] = mapped_column(Float, nullable=False)
    lead_time_days: Mapped[int] = mapped_column(Integer, nullable=False)
    stockout_date: Mapped[date] = mapped_column(Date, nullable=False)
    risk_level: Mapped[str] = mapped_column(String(24), nullable=False)  # Critical, High, Medium, Healthy
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    assessed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    batch = relationship("MedicineBatch")


class ExpiryAssessment(Base):
    __tablename__ = "expiry_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id", ondelete="CASCADE"), nullable=False, index=True)
    days_to_expiry: Mapped[int] = mapped_column(Integer, nullable=False)
    expected_use_before_expiry: Mapped[int] = mapped_column(Integer, nullable=False)
    surplus_units: Mapped[int] = mapped_column(Integer, nullable=False)
    window_bucket: Mapped[str] = mapped_column(String(16), nullable=False)  # 7d, 30d, 90d, >90d
    recommended_action: Mapped[str] = mapped_column(String(160), nullable=False)
    assessed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    batch = relationship("MedicineBatch")


class TransferProposal(Base):
    __tablename__ = "transfer_proposals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    proposal_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id", ondelete="RESTRICT"), nullable=False)
    donor_batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id", ondelete="RESTRICT"), nullable=False)
    donor_facility_id: Mapped[int] = mapped_column(ForeignKey("facilities.id", ondelete="RESTRICT"), nullable=False)
    receiver_facility_id: Mapped[int] = mapped_column(ForeignKey("facilities.id", ondelete="RESTRICT"), nullable=False)
    transferable_stock: Mapped[int] = mapped_column(Integer, nullable=False)
    recommended_qty: Mapped[int] = mapped_column(Integer, nullable=False)
    transit_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=20)
    risk_tag: Mapped[str] = mapped_column(String(32), nullable=False)  # Critical Risk, Near Expiry
    expected_benefit: Mapped[str] = mapped_column(Text, nullable=False)
    safety_floor_days_used: Mapped[int] = mapped_column(Integer, nullable=False, default=7)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")  # pending, approved, rejected
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    medicine = relationship("Medicine")
    donor_facility = relationship("Facility", foreign_keys=[donor_facility_id])
    receiver_facility = relationship("Facility", foreign_keys=[receiver_facility_id])
    decisions: Mapped[list["TransferDecision"]] = relationship(back_populates="proposal", cascade="all, delete-orphan")


class TransferDecision(Base):
    __tablename__ = "transfer_decisions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    proposal_id: Mapped[int] = mapped_column(ForeignKey("transfer_proposals.id", ondelete="CASCADE"), nullable=False, index=True)
    decision: Mapped[str] = mapped_column(String(24), nullable=False)  # approved, rejected
    decided_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    comment: Mapped[str | None] = mapped_column(String(255), nullable=True)
    decided_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    proposal: Mapped["TransferProposal"] = relationship(back_populates="decisions")


class ProcurementRun(Base):
    __tablename__ = "procurement_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    triggered_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    safety_floor_days: Mapped[int] = mapped_column(Integer, nullable=False, default=7)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    lines: Mapped[list["ProcurementLine"]] = relationship(back_populates="run", cascade="all, delete-orphan")


class ProcurementLine(Base):
    __tablename__ = "procurement_lines"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    run_id: Mapped[int] = mapped_column(ForeignKey("procurement_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id", ondelete="RESTRICT"), nullable=False)
    facility_id: Mapped[int] = mapped_column(ForeignKey("facilities.id", ondelete="RESTRICT"), nullable=False)
    current_stock: Mapped[int] = mapped_column(Integer, nullable=False)
    demand_30d: Mapped[int] = mapped_column(Integer, nullable=False)
    safety_stock: Mapped[int] = mapped_column(Integer, nullable=False)
    reorder_point: Mapped[int] = mapped_column(Integer, nullable=False)
    transfer_credit: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    order_qty: Mapped[int] = mapped_column(Integer, nullable=False)
    priority: Mapped[str] = mapped_column(String(24), nullable=False)  # Urgent, High, Standard
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")  # pending, approved

    run: Mapped["ProcurementRun"] = relationship(back_populates="lines")
    medicine = relationship("Medicine")
    facility = relationship("Facility")
    purchase_order: Mapped["PurchaseOrder | None"] = relationship(back_populates="line", uselist=False)


class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    po_number: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    line_id: Mapped[int] = mapped_column(ForeignKey("procurement_lines.id", ondelete="CASCADE"), unique=True, nullable=False)
    approved_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    line: Mapped["ProcurementLine"] = relationship(back_populates="purchase_order")
