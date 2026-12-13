from fastapi.testclient import TestClient

from backend.main import app


def test_health():
    r = TestClient(app, base_url="http://127.0.0.1").get("/api/health")
    assert r.status_code == 200
    assert r.json() == {
        "status": "ok",
        "today": "2027-01-15",
    }  # the date the app treats as today
