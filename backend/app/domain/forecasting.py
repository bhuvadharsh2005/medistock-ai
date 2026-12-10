from __future__ import annotations

import math
from datetime import date, timedelta

import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge


def _build_lag_features(series: np.ndarray, start_idx: int = 7) -> tuple[np.ndarray, np.ndarray]:
    """Create deterministic lag + seasonality features from a daily consumption array."""
    rows: list[list[float]] = []
    targets: list[float] = []
    for i in range(start_idx, len(series)):
        lag_1 = float(series[i - 1])
        lag_7 = float(series[i - 7])
        roll_7 = float(np.mean(series[i - 7 : i]))
        angle = (i % 7) * (2.0 * math.pi / 7.0)
        rows.append([lag_1, lag_7, roll_7, math.sin(angle), math.cos(angle), float(i)])
        targets.append(float(series[i]))
    return np.asarray(rows, dtype=float), np.asarray(targets, dtype=float)


def generate_demand_forecast(
    daily_records: list[tuple[date, int]],
    horizon_key: str = "30D",
    current_inventory: int | None = None,
) -> dict:
    """Aggregate daily consumption with Pandas and forecast future periods using scikit-learn Ridge."""
    if not daily_records:
        return {
            "horizon_key": horizon_key,
            "model_name": "RidgeLagForecaster",
            "threshold_units": 0,
            "points": [],
        }

    df = pd.DataFrame(daily_records, columns=["date", "units"])
    daily_df = (
        df.groupby("date", as_index=False)["units"]
        .sum()
        .sort_values("date")
        .reset_index(drop=True)
    )

    values = daily_df["units"].to_numpy(dtype=float)
    last_date: date = daily_df["date"].iloc[-1]

    # Forecast next 21 days deterministically with Ridge regression + walk-forward backtest
    horizon_days = 21 if horizon_key in ("7D", "30D") else 90
    mae = 0.0
    mape = 0.0
    residual_std = 0.0
    if len(values) >= 14:
        X, y = _build_lag_features(values, start_idx=7)
        split = max(5, int(len(X) * 0.8))
        if split < len(X):
            bt_model = Ridge(alpha=1.0)
            bt_model.fit(X[:split], y[:split])
            bt_preds = np.maximum(1.0, bt_model.predict(X[split:]))
            errs = np.abs(y[split:] - bt_preds)
            mae = round(float(np.mean(errs)), 2)
            mape = round(float(np.mean(errs / np.maximum(1.0, y[split:])) * 100.0), 1)
            residual_std = float(np.std(y[split:] - bt_preds))
        model = Ridge(alpha=1.0)
        model.fit(X, y)
        if residual_std == 0.0:
            residual_std = float(np.std(y - np.maximum(1.0, model.predict(X))))
        history_buf = list(values)
        future_preds: list[float] = []
        for step in range(horizon_days):
            idx = len(history_buf)
            angle = (idx % 7) * (2.0 * math.pi / 7.0)
            feat = np.asarray(
                [[
                    history_buf[-1],
                    history_buf[-7],
                    float(np.mean(history_buf[-7:])),
                    math.sin(angle),
                    math.cos(angle),
                    float(idx),
                ]],
                dtype=float,
            )
            pred_val = max(1.0, float(model.predict(feat)[0]))
            future_preds.append(pred_val)
            history_buf.append(pred_val)
    else:
        avg = float(np.mean(values))
        future_preds = [max(1.0, avg) for _ in range(horizon_days)]

    if horizon_key == "7D":
        # 4 historical days + Today + 2 forecast days
        hist_slice = values[-5:]
        hist_dates = [last_date - timedelta(days=len(hist_slice) - 1 - i) for i in range(len(hist_slice))]
        threshold = round(float(np.mean(hist_slice)) * 0.95)
        points = []
        for i, (d, v) in enumerate(zip(hist_dates, hist_slice)):
            is_today = i == len(hist_slice) - 1
            label = "Today" if is_today else d.strftime("%b %d")
            val_int = round(float(v))
            points.append({
                "period": label,
                "historical": val_int,
                "predicted": val_int if is_today else None,
                "threshold": threshold,
                "inventory": current_inventory,
            })
        for step in range(2):
            d = last_date + timedelta(days=step + 1)
            points.append({
                "period": d.strftime("%b %d"),
                "historical": None,
                "predicted": round(future_preds[step]),
                "threshold": threshold,
                "inventory": current_inventory,
            })
    elif horizon_key == "90D":
        # 3 historical 30-day buckets + 3 predicted 30-day buckets
        chunk = max(1, len(values) // 3)
        h_buckets = [
            round(float(np.sum(values[max(0, len(values) - 3 * chunk) : max(0, len(values) - 2 * chunk)]))),
            round(float(np.sum(values[max(0, len(values) - 2 * chunk) : max(0, len(values) - chunk)]))),
            round(float(np.sum(values[max(0, len(values) - chunk) :]))),
        ]
        p_buckets = [
            round(float(np.sum(future_preds[0:30]))),
            round(float(np.sum(future_preds[30:60]))),
            round(float(np.sum(future_preds[60:90]))),
        ]
        threshold = round(float(np.mean(h_buckets)) * 0.95)
        labels_h = ["Month -2", "Month -1", "Today"]
        labels_p = ["Month +1", "Month +2", "Month +3"]
        points = []
        for i, (lbl, val) in enumerate(zip(labels_h, h_buckets)):
            is_today = i == len(labels_h) - 1
            points.append({
                "period": lbl,
                "historical": val,
                "predicted": val if is_today else None,
                "threshold": threshold,
                "inventory": current_inventory,
            })
        for lbl, val in zip(labels_p, p_buckets):
            points.append({
                "period": lbl,
                "historical": None,
                "predicted": val,
                "threshold": threshold,
                "inventory": current_inventory,
            })
    else:
        # 30D default: 4 weekly historical buckets (Week 1, Week 2, Week 3, Today) + Week 5, Week 6
        tail = values[-28:] if len(values) >= 28 else values
        w_size = max(1, len(tail) // 4)
        h_weeks = [
            round(float(np.sum(tail[0:w_size]))),
            round(float(np.sum(tail[w_size : 2 * w_size]))),
            round(float(np.sum(tail[2 * w_size : 3 * w_size]))),
            round(float(np.sum(tail[3 * w_size :]))),
        ]
        p_weeks = [
            round(float(np.sum(future_preds[0:7]))),
            round(float(np.sum(future_preds[7:14]))),
        ]
        threshold = round(float(np.mean(h_weeks)) * 0.95)
        points = []
        for i, (lbl, val) in enumerate(zip(["Week 1", "Week 2", "Week 3", "Today"], h_weeks)):
            is_today = i == 3
            points.append({
                "period": lbl,
                "historical": val,
                "predicted": val if is_today else None,
                "threshold": threshold,
                "inventory": current_inventory,
            })
        for lbl, val in zip(["Week 5", "Week 6"], p_weeks):
            points.append({
                "period": lbl,
                "historical": None,
                "predicted": val,
                "threshold": threshold,
                "inventory": current_inventory,
            })

    band_scale = 1.28 * residual_std * math.sqrt(1 if horizon_key == "7D" else (7 if horizon_key == "30D" else 30))
    for pt in points:
        if pt["predicted"] is not None and pt["historical"] is None:
            pt["ci_low"] = max(0, round(pt["predicted"] - band_scale))
            pt["ci_high"] = round(pt["predicted"] + band_scale)

    return {
        "horizon_key": horizon_key,
        "model_name": "RidgeLagForecaster",
        "threshold_units": threshold,
        "metrics": {
            "mae": mae,
            "mape": mape,
            "confidence_level": "80%",
        },
        "points": points,
    }
