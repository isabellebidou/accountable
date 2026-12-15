from datetime import date

import pytest
from fastapi.testclient import TestClient
from jwt import PyJWKClient
from sqlalchemy import insert

from backend import db
from backend.tests import auth_stand_in

TODAY = date(2027, 1, 15)
SUPABASE_URL = "https://test.supabase.invalid"


def signed_in(email: str = auth_stand_in.EMAIL) -> dict:
    return {"Authorization": f"Bearer {auth_stand_in.make_token(email)}"}


@pytest.fixture(autouse=True)
def test_db(tmp_path, monkeypatch):
    """Every test gets its own empty database file and a fixed today."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    # the test key stands in for Supabase's, so no request leaves this computer
    monkeypatch.setattr(
        PyJWKClient, "fetch_data", lambda _self: {"keys": [auth_stand_in.JWK]}
    )
    engine, _ = db.init_db(seed_new=False)
    yield engine
    engine.dispose()


@pytest.fixture
def engine(test_db):
    return test_db


@pytest.fixture
def client(test_db):
    from backend.main import app

    with TestClient(app, base_url="http://127.0.0.1", headers=signed_in()) as c:
        yield c


class Maker:
    """Create records through the API with sensible defaults."""

    def __init__(self, client):
        self.client = client

    def _post(self, path, body):
        r = self.client.post(path, json=body)
        assert r.status_code == 201, r.text
        return r.json()

    def org(self, name="Acme", **kw):
        return self._post("/api/organizations", {"name": name} | kw)

    def contact(self, org=None, name="Pat", **kw):
        body = {
            "name": name,
            "status": "lead",
            "organization_id": org["id"] if org else None,
        }
        return self._post("/api/contacts", body | kw)

    def deal(self, org, contact=None, name="Deal", stage="New", value=1000, **kw):
        body = {
            "name": name,
            "organization_id": org["id"],
            "contact_id": contact["id"] if contact else None,
            "stage": stage,
            "value": value,
        }
        return self._post("/api/deals", body | kw)

    def activity(self, **kw):
        """Insert an activity straight into the database, so these tests do not depend on its endpoint."""
        values = {
            "type": "note",
            "description": "x",
            "occurred_at": date(2027, 1, 10),
            "done": False,
        } | kw
        with db.get_engine().begin() as conn:
            statement = (
                insert(db.activities).values(**values).returning(db.activities.c.id)
            )
            return conn.execute(statement).scalar_one()


@pytest.fixture
def make(client):
    return Maker(client)
