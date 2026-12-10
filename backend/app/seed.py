from __future__ import annotations

import math
import os
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password, verify_password
from app.config import get_settings
from app.database import SessionLocal
from app.models import (
    ActivityEvent,
    Alert,
    ConsumptionDaily,
    Facility,
    Medicine,
    MedicineBatch,
    ProcurementLine,
    ProcurementRun,
    Region,
    StockMovement,
    Supplier,
    TherapeuticCategory,
    TransferCorridor,
    TransferProposal,
    User,
    UserPreference,
)


def seed_database(db: Session) -> dict[str, int]:
    """Idempotently populate the MediStock AI database with reconciled healthcare data."""
    if db.scalar(select(User.id).limit(1)) is not None:
        return {"status": 0, "already_seeded": 1}

    settings = get_settings()
    ref_date = settings.REFERENCE_DATE

    # 1. Users (4 RBAC roles) & Preferences
    demo_pw_hash = hash_password(settings.DEMO_USER_PASSWORD or "medistock-demo")
    elena = User(
        email="elena.vance@medistock.ai",
        full_name="Dr. Elena Vance",
        title="Supply Chain Director",
        role="approver",
        role_label="Authorized Transfer Approver",
        password_hash=demo_pw_hash,
        is_active=True,
    )
    operator = User(
        email="marcus.chen@medistock.ai",
        full_name="Marcus Chen",
        title="Pharmacy Inventory Lead",
        role="operator",
        role_label="Inventory Operator",
        password_hash=demo_pw_hash,
        is_active=True,
    )
    viewer = User(
        email="priya.patel@medistock.ai",
        full_name="Dr. Priya Patel",
        title="Clinical Auditor",
        role="viewer",
        role_label="Read-Only Auditor",
        password_hash=demo_pw_hash,
        is_active=True,
    )
    admin = User(
        email="admin@medistock.ai",
        full_name="Network Admin",
        title="Platform Administrator",
        role="admin",
        role_label="System Administrator",
        password_hash=demo_pw_hash,
        is_active=True,
    )
    db.add_all([elena, operator, viewer, admin])
    db.flush()

    db.add(
        UserPreference(
            user_id=elena.id,
            default_scope="All Facilities",
            safety_stock_floor_days=7,
            stockout_alerts_enabled=True,
            expiry_alerts_enabled=True,
            redistribution_alerts_enabled=True,
        )
    )

    # 2. Regions & Facilities (including Riverview Clinic reconciled)
    regions = {
        name: Region(name=name)
        for name in ("Northeast", "Midwest", "West", "South")
    }
    db.add_all(regions.values())
    db.flush()

    facilities_spec = [
        ("FAC-SJ", "St. Jude Regional", "Regional Hub", "Northeast", True, 420, 5000, "Operational"),
        ("FAC-MG", "Metro General", "Hospital", "Northeast", False, 340, 3200, "At Risk"),
        ("FAC-NH", "Northside Hub", "Distribution Hub", "Midwest", True, 260, 4800, "Operational"),
        ("FAC-MV", "Mercy Valley", "Clinic", "West", False, 110, 1400, "Warning"),
        ("FAC-RC", "Riverview Clinic", "Outpatient Clinic", "South", False, 85, 1100, "Operational"),
    ]
    facilities: dict[str, Facility] = {}
    for code, name, ftype, reg, is_hub, beds, cap, status in facilities_spec:
        fac = Facility(
            code=code,
            name=name,
            facility_type=ftype,
            region_id=regions[reg].id,
            is_hub=is_hub,
            bed_count=beds,
            cold_chain_capacity=cap,
            status=status,
        )
        db.add(fac)
        facilities[name] = fac
    db.flush()

    corridors_spec = [
        ("St. Jude Regional", "Metro General", 18, True),
        ("Mercy Valley", "Northside Hub", 24, True),
        ("St. Jude Regional", "Riverview Clinic", 22, True),
        ("Northside Hub", "St. Jude Regional", 35, True),
    ]
    for src, dst, mins, cold in corridors_spec:
        db.add(
            TransferCorridor(
                from_facility_id=facilities[src].id,
                to_facility_id=facilities[dst].id,
                transit_minutes=mins,
                cold_chain_enabled=cold,
                is_active=True,
            )
        )

    # 3. Categories, Suppliers, Medicines
    categories = {
        name: TherapeuticCategory(name=name)
        for name in ("Endocrinology", "Antibiotics", "Emergency", "Cardiovascular")
    }
    db.add_all(categories.values())

    suppliers = {
        name: Supplier(name=name, default_lead_days=lead, reliability_score=rel)
        for name, lead, rel in (
            ("NovoCare Bio", 6, 97),
            ("MedCore Pharma", 4, 96),
            ("Apex Generics", 5, 94),
            ("VitalRx Labs", 3, 99),
            ("BioHealth Inc.", 4, 98),
        )
    }
    db.add_all(suppliers.values())
    db.flush()

    medicines_spec = [
        ("MED-104", "Insulin Glargine 100U/mL", "Endocrinology", "NovoCare Bio", "vials", 6, True, 42),
        ("MED-218", "Amoxicillin 500mg Caps", "Antibiotics", "MedCore Pharma", "caps", 4, False, 8),
        ("MED-305", "Ceftriaxone 1g Vial", "Antibiotics", "Apex Generics", "vials", 5, False, 19),
        ("MED-412", "Epinephrine 1mg/mL", "Emergency", "VitalRx Labs", "ampules", 3, True, 34),
        ("MED-509", "Atorvastatin 20mg Tabs", "Cardiovascular", "MedCore Pharma", "tabs", 5, False, 12),
        ("MED-620", "Heparin Sodium 5000U", "Cardiovascular", "BioHealth Inc.", "vials", 4, True, 28),
        ("MED-710", "Azithromycin 250mg", "Antibiotics", "Apex Generics", "tabs", 4, False, 14),
        ("MED-815", "Vancomycin 500mg", "Antibiotics", "VitalRx Labs", "vials", 5, True, 46),
    ]
    medicines: dict[str, Medicine] = {}
    for sku, name, cat, sup, unit, lead, cold, cost in medicines_spec:
        med = Medicine(
            sku=sku,
            name=name,
            category_id=categories[cat].id,
            supplier_id=suppliers[sup].id,
            unit_label=unit,
            lead_time_days=lead,
            requires_cold_chain=cold,
            unit_cost_usd=cost,
        )
        db.add(med)
        medicines[name] = med
    db.flush()

    # 4. Reconciled Batches + Initial Receipt Movements
    batches_spec = [
        ("B-2026-412", "Insulin Glargine 100U/mL", "Metro General", 45, 15, date(2027, 3, 18), 6, "Critical"),
        ("B-2026-413", "Insulin Glargine 100U/mL", "St. Jude Regional", 270, 15, date(2027, 4, 10), 6, "Healthy"),
        ("B-2026-779", "Amoxicillin 500mg Caps", "Northside Hub", 1420, 48, date(2027, 8, 22), 4, "Healthy"),
        ("B-2026-882", "Ceftriaxone 1g Vial", "Mercy Valley", 190, 12, date(2026, 12, 13), 5, "Near Expiry"),
        ("B-2026-509", "Epinephrine 1mg/mL", "St. Jude Regional", 320, 18, date(2027, 5, 4), 3, "Healthy"),
        ("B-2026-615", "Atorvastatin 20mg Tabs", "Metro General", 110, 22, date(2027, 7, 19), 5, "Low Stock"),
        ("B-2026-331", "Heparin Sodium 5000U", "St. Jude Regional", 840, 24, date(2027, 1, 12), 4, "Healthy"),
        ("B-2026-332", "Heparin Sodium 5000U", "Northside Hub", 410, 12, date(2027, 1, 4), 4, "Near Expiry"),
        ("B-2026-904", "Azithromycin 250mg", "Mercy Valley", 140, 20, date(2027, 6, 15), 4, "Low Stock"),
        ("B-2026-918", "Vancomycin 500mg", "Northside Hub", 95, 10, date(2026, 12, 28), 5, "Near Expiry"),
    ]
    batches: dict[str, MedicineBatch] = {}
    for code, med_name, fac_name, qty, daily, exp, lead, status in batches_spec:
        batch = MedicineBatch(
            batch_code=code,
            medicine_id=medicines[med_name].id,
            facility_id=facilities[fac_name].id,
            qty_on_hand=qty,
            daily_consumption=daily,
            expiry_date=exp,
            lead_time_days=lead,
            status=status,
        )
        db.add(batch)
        batches[code] = batch
    db.flush()

    for code, batch in batches.items():
        db.add(
            StockMovement(
                batch_id=batch.id,
                movement_type="receipt",
                qty_delta=batch.qty_on_hand,
                reference_type="seed",
                reference_id=code,
                note="Initial reconciled inventory receipt",
                created_by_id=elena.id,
            )
        )

    # 5. 90 Days of Deterministic Consumption History (2026-09-09 .. 2026-12-07)
    consumption_rows: list[ConsumptionDaily] = []
    seen_pairs: set[tuple[int, int]] = set()
    for batch in batches.values():
        pair = (batch.facility_id, batch.medicine_id)
        if pair in seen_pairs:
            continue
        seen_pairs.add(pair)
        base = batch.daily_consumption
        for day_offset in range(90):
            c_date = ref_date - timedelta(days=89 - day_offset)
            seasonal = math.sin((day_offset + batch.medicine_id) * 0.21) * 0.14
            trend = (day_offset / 89.0) * 0.08
            units = max(1, round(base * (1.0 + seasonal + trend)))
            consumption_rows.append(
                ConsumptionDaily(
                    facility_id=batch.facility_id,
                    medicine_id=batch.medicine_id,
                    consumption_date=c_date,
                    units_consumed=units,
                )
            )
    db.add_all(consumption_rows)

    # 6. Pending Transfer Proposals
    db.add_all(
        [
            TransferProposal(
                proposal_code="PROP-101",
                medicine_id=medicines["Insulin Glargine 100U/mL"].id,
                donor_batch_id=batches["B-2026-413"].id,
                donor_facility_id=facilities["St. Jude Regional"].id,
                receiver_facility_id=facilities["Metro General"].id,
                transferable_stock=60,
                recommended_qty=25,
                transit_minutes=18,
                risk_tag="Critical Risk",
                expected_benefit=(
                    "Extends Metro General coverage by 48 hours and prevents critical stockout "
                    "while preserving St. Jude's 14-day safety buffer."
                ),
                safety_floor_days_used=7,
                status="pending",
            ),
            TransferProposal(
                proposal_code="PROP-102",
                medicine_id=medicines["Ceftriaxone 1g Vial"].id,
                donor_batch_id=batches["B-2026-882"].id,
                donor_facility_id=facilities["Mercy Valley"].id,
                receiver_facility_id=facilities["Northside Hub"].id,
                transferable_stock=118,
                recommended_qty=80,
                transit_minutes=24,
                risk_tag="Near Expiry",
                expected_benefit=(
                    "Prevents expiry wastage of 80 vials (Batch B-2026-882) by routing to "
                    "high-consumption hub before Dec 13."
                ),
                safety_floor_days_used=7,
                status="pending",
            ),
        ]
    )

    # 7. Initial Procurement Run & Lines (matching 470, 670, 560)
    proc_run = ProcurementRun(triggered_by_id=elena.id, safety_floor_days=7)
    db.add(proc_run)
    db.flush()

    db.add_all(
        [
            ProcurementLine(
                run_id=proc_run.id,
                medicine_id=medicines["Insulin Glargine 100U/mL"].id,
                facility_id=facilities["Metro General"].id,
                current_stock=45,
                demand_30d=450,
                safety_stock=90,
                reorder_point=180,
                transfer_credit=25,
                order_qty=470,
                priority="Urgent",
                status="pending",
            ),
            ProcurementLine(
                run_id=proc_run.id,
                medicine_id=medicines["Atorvastatin 20mg Tabs"].id,
                facility_id=facilities["Metro General"].id,
                current_stock=110,
                demand_30d=660,
                safety_stock=120,
                reorder_point=230,
                transfer_credit=0,
                order_qty=670,
                priority="High",
                status="pending",
            ),
            ProcurementLine(
                run_id=proc_run.id,
                medicine_id=medicines["Azithromycin 250mg"].id,
                facility_id=facilities["Mercy Valley"].id,
                current_stock=140,
                demand_30d=600,
                safety_stock=100,
                reorder_point=180,
                transfer_credit=0,
                order_qty=560,
                priority="Standard",
                status="pending",
            ),
        ]
    )

    # 8. Alerts (4 active alerts matching badge count)
    db.add_all(
        [
            Alert(
                user_id=elena.id,
                severity="Critical",
                category="stockout",
                title="Critical Stockout Risk: Insulin Glargine",
                message="Metro General has 45 units (3 days cover) against a 6-day supplier lead time.",
                facility_name="Metro General",
                batch_code="B-2026-412",
            ),
            Alert(
                user_id=elena.id,
                severity="Warning",
                category="expiry",
                title="Near-Expiry Alert: Ceftriaxone 1g Vial",
                message="Batch B-2026-882 at Mercy Valley expires Dec 13, 2026 with 118 surplus units.",
                facility_name="Mercy Valley",
                batch_code="B-2026-882",
            ),
            Alert(
                user_id=elena.id,
                severity="Warning",
                category="stockout",
                title="Low Stock Warning: Atorvastatin 20mg",
                message="Metro General buffer reached 5 days cover, matching the 5-day supplier lead time.",
                facility_name="Metro General",
                batch_code="B-2026-615",
            ),
            Alert(
                user_id=elena.id,
                severity="Info",
                category="redistribution",
                title="2 AI Redistribution Proposals Ready",
                message="Human approval required for Insulin Glargine (25u) and Ceftriaxone (80u) transfers.",
                facility_name="St. Jude Regional",
                batch_code="B-2026-413",
            ),
        ]
    )

    # 9. Initial Activity Feed
    db.add_all(
        [
            ActivityEvent(
                actor_name="MediStock AI Engine",
                action_type="proposal_generated",
                summary="Generated transfer proposal PROP-101 (Insulin Glargine 25u -> Metro General)",
                facility_name="Metro General",
            ),
            ActivityEvent(
                actor_name="MediStock AI Engine",
                action_type="expiry_flagged",
                summary="Flagged Ceftriaxone Batch B-2026-882 for FEFO redistribution (118 surplus units)",
                facility_name="Mercy Valley",
            ),
            ActivityEvent(
                actor_name="Dr. Elena Vance",
                action_type="system_audit",
                summary="Verified 90-day consumption ledger and safety stock floor (7 days)",
                facility_name="St. Jude Regional",
            ),
        ]
    )

    db.commit()
    return {
        "status": 1,
        "batches": len(batches),
        "consumption_rows": len(consumption_rows),
        "alerts": 4,
    }


DEMO_USER_EMAILS = (
    "elena.vance@medistock.ai",
    "marcus.chen@medistock.ai",
    "priya.patel@medistock.ai",
    "admin@medistock.ai",
)


def ensure_demo_passwords(db: Session, password: str) -> int:
    """Align existing seeded demo accounts with DEMO_USER_PASSWORD.

    Runs at startup when ENSURE_DEMO_PASSWORD=1. Only touches accounts that
    already exist, so it is safe on an already-seeded database and never
    creates duplicate users. Returns the number of accounts updated.
    """
    users = db.scalars(select(User).where(User.email.in_(DEMO_USER_EMAILS))).all()
    changed = 0
    for user in users:
        if not user.password_hash or not verify_password(password, user.password_hash):
            user.password_hash = hash_password(password)
            changed += 1
    if changed:
        db.commit()
    return changed


if __name__ == "__main__":
    settings = get_settings()
    with SessionLocal() as session:
        result = seed_database(session)
        print(f"Seed result: {result}")
        if os.environ.get("ENSURE_DEMO_PASSWORD", "0") == "1":
            updated = ensure_demo_passwords(session, settings.DEMO_USER_PASSWORD)
            print(f"Demo password sync: {updated} account(s) updated")
