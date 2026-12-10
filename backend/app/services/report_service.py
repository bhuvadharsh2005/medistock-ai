from __future__ import annotations

import csv
import io

from fastapi import HTTPException, status
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.models import ReportExport
from app.services.intelligence_service import (
    get_expiry_assessments,
    get_risk_assessments,
    list_procurement_lines,
    list_transfer_proposals,
)
from app.services.inventory_service import list_batches

REPORT_TITLES = {
    "inventory-health": "Inventory Health & Batch Audit Report",
    "consumption": "Medicine Consumption & Demand Report",
    "stockout": "Stockout Risk & Lead-Time Coverage Report",
    "expiry": "Expiry Intelligence & FEFO Surplus Report",
    "redistribution": "Smart Redistribution Proposals Report",
    "procurement": "Procurement & Purchase Order Report",
}


def _period_to_days(period_label: str) -> int:
    lower = period_label.lower()
    if "90" in lower or "q4" in lower:
        return 90
    if "7" in lower:
        return 7
    return 30


def _collect_rows(db: Session, slug: str, facility_scope: str, period_label: str = "30d") -> tuple[list[str], list[list[str]]]:
    fac_filter = None if facility_scope.startswith("All ") else facility_scope
    days_window = _period_to_days(period_label)
    if slug == "inventory-health":
        items = list_batches(db, facility_name=fac_filter)
        headers = ["Batch", "Medicine", "Facility", "Qty", "Daily", "Cover(d)", "Expiry", "Status"]
        rows = [[b.batch, b.name, b.facility, str(b.qty), str(b.daily), str(b.days_of_cover), b.expiry, b.status] for b in items]
        return headers, rows
    if slug == "consumption":
        items = list_batches(db, facility_name=fac_filter)
        headers = ["Medicine", "Facility", "Daily Use", "30d Demand", "Current Stock"]
        rows = [[b.name, b.facility, str(b.daily), str(b.daily * 30), str(b.qty)] for b in items]
        return headers, rows
    if slug == "stockout":
        items = get_risk_assessments(db, facility_name=fac_filter, horizon_days=days_window)
        headers = ["Medicine", "Facility", "Stock", "Daily", "Days Left", "Lead(d)", "Risk"]
        rows = [[r["medicine"], r["facility"], str(r["current_stock"]), str(r["daily_use"]), str(r["days_left"]), str(r["lead_time"]), r["risk_level"]] for r in items]
        return headers, rows
    if slug == "expiry":
        items = get_expiry_assessments(db, facility_name=fac_filter, window_days=days_window)
        headers = ["Batch", "Medicine", "Facility", "Qty", "Days Left", "Surplus", "Action"]
        rows = [[e["batch_code"], e["medicine"], e["facility"], str(e["qty_on_hand"]), str(e["days_to_expiry"]), str(e["surplus_units"]), e["recommended_action"]] for e in items]
        return headers, rows
    if slug == "redistribution":
        items = list_transfer_proposals(db)
        headers = ["Code", "Medicine", "Donor", "Receiver", "Qty", "Risk", "Status"]
        rows = [[p["proposal_code"], p["medicine"], p["donor_facility"], p["receiver_facility"], str(p["recommended_qty"]), p["risk_tag"], p["status"]] for p in items]
        return headers, rows
    if slug == "procurement":
        items = list_procurement_lines(db)
        headers = ["Medicine", "Facility", "Stock", "30d Demand", "Safety", "Order Qty", "Priority", "Status"]
        rows = [[l["medicine"], l["facility"], str(l["stock"]), str(l["demand30d"]), str(l["safety"]), str(l["orderQty"]), l["priority"], l["status"]] for l in items]
        return headers, rows

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Unknown report slug '{slug}'")


def generate_report_bytes(
    db: Session,
    slug: str,
    export_format: str,
    facility_scope: str = "All Facilities",
    period_label: str = "30d",
) -> tuple[bytes, str, str]:
    if slug not in REPORT_TITLES:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Unknown report slug '{slug}'")

    headers, rows = _collect_rows(db, slug, facility_scope, period_label)
    title = REPORT_TITLES[slug]

    db.add(
        ReportExport(
            slug=slug,
            export_format=export_format,
            facility_scope=facility_scope,
            period_label=period_label,
            storage_key=f"local/reports/{slug}.{export_format}",
        )
    )
    db.commit()

    if export_format == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(headers)
        writer.writerows(rows)
        return buf.getvalue().encode("utf-8"), "text/csv", f"medistock-{slug}.csv"

    # PDF via ReportLab
    pdf_buf = io.BytesIO()
    doc = SimpleDocTemplate(pdf_buf, pagesize=letter, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    elements = [
        Paragraph(f"<b>MediStock AI</b> — {title}", styles["Title"]),
        Paragraph(f"Scope: {facility_scope} &nbsp;|&nbsp; Period: {period_label}", styles["Normal"]),
        Spacer(1, 14),
    ]
    table_data = [headers] + (rows if rows else [["No matching records"] + [""] * (len(headers) - 1)])
    tbl = Table(table_data, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f4c5c")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(tbl)
    doc.build(elements)
    return pdf_buf.getvalue(), "application/pdf", f"medistock-{slug}.pdf"
