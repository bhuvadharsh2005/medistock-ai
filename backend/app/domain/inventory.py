from __future__ import annotations

import math
from datetime import date


def days_of_cover(qty: int, daily_consumption: int) -> float:
    """Return raw days of stock coverage."""
    if daily_consumption <= 0:
        return float(qty) if qty > 0 else 0.0
    return qty / daily_consumption


def display_days_of_cover(qty: int, daily_consumption: int) -> int:
    """Return floored integer days of cover matching the Inventory drawer."""
    return math.floor(days_of_cover(qty, daily_consumption))


def classify_batch_status(
    qty: int,
    daily_consumption: int,
    expiry_date: date,
    reference_date: date,
    near_expiry_days: int = 30,
) -> str:
    """Classify batch status while honoring both stock cover and 30-day expiry."""
    cover = days_of_cover(qty, daily_consumption)
    days_to_exp = (expiry_date - reference_date).days

    if cover < 5:
        return "Critical"
    if days_to_exp <= near_expiry_days:
        return "Near Expiry"
    if cover < 10:
        return "Low Stock"
    return "Healthy"


def apply_restock(
    qty: int,
    daily_consumption: int,
    expiry_date: date,
    reference_date: date,
    current_status: str,
    add_qty: int = 100,
) -> tuple[int, str]:
    """Add restock units and recompute status, preserving Near Expiry when applicable."""
    new_qty = qty + add_qty
    days_to_exp = (expiry_date - reference_date).days
    if current_status == "Near Expiry" and days_to_exp <= 30:
        return new_qty, "Near Expiry"
    return new_qty, classify_batch_status(new_qty, daily_consumption, expiry_date, reference_date)
