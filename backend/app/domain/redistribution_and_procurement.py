from __future__ import annotations


def calculate_donor_transferable(
    donor_qty: int,
    donor_daily: int,
    safety_floor_days: int = 7,
) -> int:
    """Compute maximum transferable units while preserving donor safety_stock_floor_days."""
    reserved = max(0, donor_daily * safety_floor_days)
    return max(0, donor_qty - reserved)


def calculate_order_quantity(
    demand_30d: int,
    safety_stock: int,
    current_stock: int,
    pending_transfer_credit: int = 0,
) -> int:
    """Exact procurement formula: 30d_demand + safety_stock - current_stock - pending_transfer_credit."""
    return max(0, demand_30d + safety_stock - current_stock - pending_transfer_credit)


def ai_scenario_coverage_days(
    current_stock: int,
    transfer_units: int,
    daily_use: int,
    surge_pct: float,
) -> float:
    """Compute AI Decision Center scenario coverage days."""
    effective_daily = daily_use * (1.0 + surge_pct / 100.0)
    if effective_daily <= 0:
        return 0.0
    return round((current_stock + transfer_units) / effective_daily, 1)
