from __future__ import annotations

import math
from datetime import date, timedelta


def linear_depletion_series(
    current_stock: int,
    daily_use: int,
    days_back: int = 7,
    days_forward: int = 14,
) -> list[dict[str, int | str | None]]:
    """Build deterministic linear depletion series matching StockDepletionChart."""
    series: list[dict[str, int | str | None]] = []
    for offset in range(-days_back, days_forward + 1):
        label = "Today" if offset == 0 else (f"D{offset}" if offset < 0 else f"+{offset}d")
        if offset <= 0:
            hist_val = max(0, current_stock + daily_use * abs(offset))
            proj_val = current_stock if offset == 0 else None
        else:
            hist_val = None
            proj_val = max(0, current_stock - daily_use * offset)
        series.append({
            "day": label,
            "offset": offset,
            "historical": hist_val,
            "projected": proj_val,
        })
    return series


def classify_what_if_risk(current_stock: int, daily_use: int, lead_time_days: int) -> str:
    """Classify Stockout Predictions what-if slider risk."""
    if daily_use <= 0:
        return "Healthy Buffer"
    days_remaining = current_stock / daily_use
    if days_remaining < lead_time_days:
        return "Critical"
    if days_remaining < lead_time_days + 3:
        return "Moderate"
    return "Healthy Buffer"


def assess_batch_risk(
    qty: int,
    daily_use: int,
    lead_time_days: int,
    reference_date: date,
) -> dict:
    """Compute batch stockout risk level, date, and explanation."""
    if daily_use <= 0:
        return {
            "days_left": 999.0,
            "stockout_date": reference_date + timedelta(days=365),
            "risk_level": "Healthy",
            "explanation": "Zero daily consumption recorded.",
        }

    days_left = round(qty / daily_use, 1)
    stockout_date = reference_date + timedelta(days=math.floor(qty / daily_use))

    if days_left < lead_time_days:
        risk_level = "Critical"
        explanation = (
            f"Predicted to run out in {int(days_left)} days ({stockout_date.strftime('%b %d')}) "
            f"because {qty} remaining units cannot cover {daily_use} units/day demand during the {lead_time_days}-day lead time."
        )
    elif days_left <= lead_time_days:
        risk_level = "High"
        explanation = (
            f"{qty} units at {daily_use}/day leaves {int(days_left)} days of coverage, "
            f"matching the {lead_time_days}-day supplier lead time."
        )
    elif days_left < lead_time_days + 4:
        risk_level = "Medium"
        explanation = (
            f"{qty} units cover {int(days_left)} days against a {lead_time_days}-day lead time; monitor closely."
        )
    else:
        risk_level = "Healthy"
        explanation = f"{qty} units provide {int(days_left)} days of coverage above the {lead_time_days}-day lead time."

    return {
        "days_left": days_left,
        "stockout_date": stockout_date,
        "risk_level": risk_level,
        "explanation": explanation,
    }


def assess_batch_expiry(
    qty: int,
    daily_use: int,
    expiry_date: date,
    reference_date: date,
) -> dict:
    """Compute days to expiry, expected consumption before expiry, and FEFO surplus."""
    days_to_expiry = max(0, (expiry_date - reference_date).days)
    expected_use = daily_use * days_to_expiry
    surplus_units = max(0, qty - expected_use)

    if days_to_expiry <= 7:
        bucket = "7d"
    elif days_to_expiry <= 30:
        bucket = "30d"
    elif days_to_expiry <= 90:
        bucket = "90d"
    else:
        bucket = ">90d"

    if surplus_units > 0 and days_to_expiry <= 30:
        action = f"Redistribute {surplus_units} surplus units via FEFO corridor"
    elif days_to_expiry <= 30:
        action = "Prioritize FEFO dispensing locally"
    else:
        action = "Standard shelf rotation"

    return {
        "days_to_expiry": days_to_expiry,
        "expected_use_before_expiry": expected_use,
        "surplus_units": surplus_units,
        "window_bucket": bucket,
        "recommended_action": action,
    }
