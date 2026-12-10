from __future__ import annotations

from datetime import date, timedelta

from app.domain import (
    ai_scenario_coverage_days,
    apply_restock,
    assess_batch_expiry,
    assess_batch_risk,
    calculate_donor_transferable,
    calculate_order_quantity,
    classify_batch_status,
    classify_what_if_risk,
    days_of_cover,
    display_days_of_cover,
    generate_demand_forecast,
    linear_depletion_series,
)

REF_DATE = date(2026, 12, 7)


def test_inventory_days_of_cover_and_status():
    assert days_of_cover(45, 15) == 3.0
    assert display_days_of_cover(45, 15) == 3
    assert display_days_of_cover(190, 12) == 15

    # Critical (< 5 days)
    assert classify_batch_status(45, 15, date(2027, 3, 18), REF_DATE) == "Critical"
    # Near Expiry (<= 30 days) even when cover >= 10
    assert classify_batch_status(190, 12, date(2026, 12, 13), REF_DATE) == "Near Expiry"
    # Low Stock (5 <= cover < 10)
    assert classify_batch_status(110, 22, date(2027, 7, 19), REF_DATE) == "Low Stock"
    # Healthy
    assert classify_batch_status(320, 18, date(2027, 5, 4), REF_DATE) == "Healthy"


def test_apply_restock_preserves_near_expiry_and_upgrades_low_stock():
    qty, status = apply_restock(110, 22, date(2027, 7, 19), REF_DATE, "Low Stock", 100)
    assert qty == 210
    assert status == "Low Stock"  # 210 / 22 = 9.54 < 10

    qty2, status2 = apply_restock(210, 22, date(2027, 7, 19), REF_DATE, "Low Stock", 100)
    assert qty2 == 310
    assert status2 == "Healthy"  # 310 / 22 = 14.09 >= 10

    qty3, status3 = apply_restock(190, 12, date(2026, 12, 13), REF_DATE, "Near Expiry", 100)
    assert qty3 == 290
    assert status3 == "Near Expiry"


def test_procurement_insulin_470_and_other_samples():
    # Insulin Glargine: 450 + 90 - 45 - 25 = 470
    assert calculate_order_quantity(450, 90, 45, 25) == 470
    # Atorvastatin: 660 + 120 - 110 - 0 = 670
    assert calculate_order_quantity(660, 120, 110, 0) == 670
    # Azithromycin: 600 + 100 - 140 - 0 = 560
    assert calculate_order_quantity(600, 100, 140, 0) == 560


def test_ceftriaxone_expiry_surplus_118():
    # Ceftriaxone B-2026-882: qty=190, daily=12, expiry Dec 13 (6 days from Dec 7)
    # expected use = 12 * 6 = 72; surplus = 190 - 72 = 118
    result = assess_batch_expiry(190, 12, date(2026, 12, 13), REF_DATE)
    assert result["days_to_expiry"] == 6
    assert result["expected_use_before_expiry"] == 72
    assert result["surplus_units"] == 118
    assert result["window_bucket"] == "7d"


def test_risk_assessment_and_depletion_and_what_if():
    risk = assess_batch_risk(45, 15, 6, REF_DATE)
    assert risk["risk_level"] == "Critical"
    assert risk["days_left"] == 3.0
    assert risk["stockout_date"] == date(2026, 12, 10)

    assert classify_what_if_risk(45, 15, 6) == "Critical"
    assert classify_what_if_risk(110, 22, 5) == "Moderate"
    assert classify_what_if_risk(320, 18, 3) == "Healthy Buffer"

    series = linear_depletion_series(45, 15, days_back=2, days_forward=4)
    today_pt = next(p for p in series if p["offset"] == 0)
    plus3_pt = next(p for p in series if p["offset"] == 3)
    plus4_pt = next(p for p in series if p["offset"] == 4)
    assert today_pt["historical"] == 45 and today_pt["projected"] == 45
    assert plus3_pt["projected"] == 0
    assert plus4_pt["projected"] == 0


def test_donor_transferable_and_ai_scenario():
    # Donor St. Jude has 270 units at 15/day. With 14d floor: 270 - 210 = 60 transferable.
    assert calculate_donor_transferable(270, 15, safety_floor_days=14) == 60
    # With Settings default 7d floor: 270 - 105 = 165 transferable.
    assert calculate_donor_transferable(270, 15, safety_floor_days=7) == 165

    # Baseline AI scenario coverage = (45 + 0) / (15 * 1.0) = 3.0 days
    assert ai_scenario_coverage_days(45, 0, 15, 0) == 3.0
    # With +25 transfer and 20% surge: (45 + 25) / (15 * 1.2) = 3.9 days
    assert ai_scenario_coverage_days(45, 25, 15, 20) == 3.9


def test_demand_forecast_is_deterministic_ml_backed():
    records = [(REF_DATE - timedelta(days=89 - i), 100 + (i % 7) * 5) for i in range(90)]
    res1 = generate_demand_forecast(records, horizon_key="30D", current_inventory=500)
    res2 = generate_demand_forecast(records, horizon_key="30D", current_inventory=500)

    assert res1 == res2  # 100% deterministic
    assert res1["model_name"] == "RidgeLagForecaster"
    assert len(res1["points"]) == 6
    assert res1["points"][3]["period"] == "Today"
    assert res1["points"][3]["historical"] == res1["points"][3]["predicted"]
    assert res1["points"][4]["historical"] is None
    assert res1["points"][4]["predicted"] > 0
