from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import get_settings
from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def _auth_headers(client: TestClient) -> dict[str, str]:
    resp = client.post("/api/v1/auth/dev-token")
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_auth_me_and_preferences_persistence(client: TestClient):
    headers = _auth_headers(client)
    me = client.get("/api/v1/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["full_name"] == "Dr. Elena Vance"
    assert me.json()["preferences"]["safety_stock_floor_days"] == 7

    upd = client.put(
        "/api/v1/me/preferences",
        headers=headers,
        json={
            "default_scope": "Metro General",
            "safety_stock_floor_days": 10,
            "stockout_alerts_enabled": True,
            "expiry_alerts_enabled": False,
            "redistribution_alerts_enabled": True,
        },
    )
    assert upd.status_code == 200
    assert upd.json()["safety_stock_floor_days"] == 10

    me2 = client.get("/api/v1/me", headers=headers)
    assert me2.json()["preferences"]["safety_stock_floor_days"] == 10


def test_unauthenticated_reads_and_reports_return_401(client: TestClient):
    assert client.get("/api/v1/dashboard/summary").status_code == 401
    assert client.get("/api/v1/batches").status_code == 401
    assert client.get("/api/v1/reports/inventory-health?format=pdf").status_code == 401


def test_login_and_rbac_viewer_blocked_from_approval(client: TestClient):
    bad = client.post("/api/v1/auth/login", json={"email": "elena.vance@medistock.ai", "password": "wrong"})
    assert bad.status_code == 401

    good = client.post("/api/v1/auth/login", json={"email": "elena.vance@medistock.ai", "password": "medistock-demo"})
    assert good.status_code == 200
    assert good.json()["role"] == "approver"

    viewer_login = client.post("/api/v1/auth/login", json={"email": "priya.patel@medistock.ai", "password": "medistock-demo"})
    assert viewer_login.status_code == 200
    viewer_headers = {"Authorization": f"Bearer {viewer_login.json()['access_token']}"}
    proposals = client.get("/api/v1/transfers/proposals", headers=viewer_headers).json()
    res = client.post(
        f"/api/v1/transfers/proposals/{proposals[0]['id']}/decision",
        headers=viewer_headers,
        json={"decision": "approved"},
    )
    assert res.status_code == 403


def test_demo_login_needs_no_password(client: TestClient):
    res = client.post("/api/v1/auth/demo-login")
    assert res.status_code == 200
    body = res.json()
    assert body["role"] == "approver"
    headers = {"Authorization": f"Bearer {body['access_token']}"}
    assert client.get("/api/v1/dashboard/summary", headers=headers).status_code == 200


def test_dashboard_summary_and_ml_forecast(client: TestClient):
    headers = _auth_headers(client)
    summary = client.get("/api/v1/dashboard/summary", headers=headers)
    assert summary.status_code == 200
    data = summary.json()
    assert data["total_facilities"] == 5
    assert data["total_batches"] == 10
    assert data["unread_alerts"] == 4

    fc = client.get("/api/v1/forecasts?horizon=30D", headers=headers)
    assert fc.status_code == 200
    fc_data = fc.json()
    assert fc_data["model_name"] == "RidgeLagForecaster"
    assert "mape" in fc_data["metrics"]
    assert len(fc_data["points"]) == 6

    assistant = client.post("/api/v1/assistant/query", headers=headers, json={"query": "Insulin"})
    assert assistant.status_code == 200
    assert "Insulin Glargine" in assistant.json()["answer"]
    assert len(assistant.json()["citations"]) > 0


def test_inventory_crud_restock_and_void(client: TestClient):
    headers = _auth_headers(client)
    created = client.post(
        "/api/v1/batches",
        headers=headers,
        json={
            "name": "Metformin 500mg",
            "category": "Endocrinology",
            "facility": "Riverview Clinic",
            "batch": "B-2026-999",
            "qty": 60,
            "daily": 10,
            "expiry": "2027-09-01",
            "supplier": "MedCore Pharma",
            "lead": 4,
        },
    )
    assert created.status_code == 201
    batch = created.json()
    assert batch["status"] == "Low Stock"

    restocked = client.post(f"/api/v1/batches/{batch['id']}/restock", headers=headers)
    assert restocked.status_code == 200
    assert restocked.json()["qty"] == 160
    assert restocked.json()["status"] == "Healthy"

    voided = client.delete(f"/api/v1/batches/{batch['id']}", headers=headers)
    assert voided.status_code == 200
    assert voided.json()["status"] == "voided"


def test_transfer_approval_and_409_conflict(client: TestClient):
    headers = _auth_headers(client)
    proposals = client.get("/api/v1/transfers/proposals", headers=headers).json()
    prop_id = proposals[0]["id"]

    res1 = client.post(
        f"/api/v1/transfers/proposals/{prop_id}/decision",
        headers=headers,
        json={"decision": "approved", "comment": "Urgent ICU coverage"},
    )
    assert res1.status_code == 200
    assert res1.json()["status"] == "approved"

    res2 = client.post(
        f"/api/v1/transfers/proposals/{prop_id}/decision",
        headers=headers,
        json={"decision": "rejected"},
    )
    assert res2.status_code == 409


def test_reports_pdf_and_csv_and_internal_job(client: TestClient):
    headers = _auth_headers(client)
    pdf_resp = client.get("/api/v1/reports/inventory-health?format=pdf", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")

    csv_resp = client.get("/api/v1/reports/procurement?format=csv", headers=headers)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]

    bad_job = client.post("/internal/jobs/recompute")
    assert bad_job.status_code == 403

    secret = get_settings().INTERNAL_JOB_SECRET
    good_job = client.post("/internal/jobs/recompute", headers={"X-Internal-Job-Secret": secret})
    assert good_job.status_code == 200
    assert good_job.json()["risk_assessments"] == 10
