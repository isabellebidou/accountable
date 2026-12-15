from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select

from backend import db, seed
from backend.main import app
from backend.tests.conftest import TODAY


def count(engine, table, *where):
    with engine.connect() as conn:
        return conn.scalar(select(func.count()).select_from(table).where(*where))


def shape(engine):
    return {t.name: count(engine, t) for t in db.metadata.sorted_tables}


def test_counts_and_coverage(engine):
    seed.seed(engine, TODAY)
    assert 10 <= count(engine, db.organizations) <= 12
    assert 25 <= count(engine, db.contacts) <= 35
    assert 25 <= count(engine, db.deals) <= 35
    assert 50 <= count(engine, db.activities) <= 80
    with engine.connect() as conn:
        industries = {r[0] for r in conn.execute(select(db.organizations.c.industry))}
        statuses = {r[0] for r in conn.execute(select(db.contacts.c.status))}
        deals = conn.execute(select(db.deals)).mappings().all()
        acts = conn.execute(select(db.activities)).mappings().all()
    assert len(industries) >= 5
    assert statuses == {"lead", "qualified", "customer"}
    for stage in ("New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"):
        assert sum(d["stage"] == stage for d in deals) >= 3
    late = [
        d
        for d in deals
        if d["stage"] in ("New", "Qualified", "Proposal", "Negotiation")
        and d["close_date"] < TODAY
    ]
    assert len(late) >= 3
    assert any(d["contact_id"] is None for d in deals)
    follow = [a for a in acts if a["follow_up_date"] and not a["done"]]
    assert any(a["follow_up_date"] < TODAY for a in follow)
    assert any(a["follow_up_date"] >= TODAY for a in follow)
    staged = {a["deal_id"] for a in acts if a["type"] == "stage_change"}
    for d in deals:
        if d["stage"] in ("Negotiation", "Won", "Lost"):
            assert d["id"] in staged


def test_same_shape_twice_and_reset_replaces_edits(engine):
    seed.seed(engine, TODAY)
    first = shape(engine)
    with engine.begin() as conn:
        conn.execute(insert(db.organizations).values(name="Extra"))
        conn.execute(db.deals.delete())
    seed.seed(engine, TODAY)
    assert shape(engine) == first
    assert count(engine, db.organizations, db.organizations.c.name == "Extra") == 0


def test_seed_uses_relative_dates(engine):
    seed.seed(engine, date(2030, 6, 1))
    with engine.connect() as conn:
        won = (
            conn.execute(select(db.deals.c.close_date).where(db.deals.c.stage == "Won"))
            .scalars()
            .all()
        )
    assert all(d.year >= 2029 for d in won)


def test_new_database_is_seeded_once_and_changes_persist(engine):
    engine.dispose()
    db.db_path().unlink()  # start from a file that does not exist
    with TestClient(app):
        assert count(db.get_engine(), db.organizations) > 0
        with db.get_engine().begin() as conn:
            conn.execute(db.organizations.delete().where(db.organizations.c.id == 1))
        remaining = count(db.get_engine(), db.organizations)
    with TestClient(app):  # same file, closed and opened again
        assert count(db.get_engine(), db.organizations) == remaining


def test_sample_records_are_added_by_sample_data(engine):
    seed.seed(engine, TODAY)
    with engine.connect() as conn:
        for table in db.metadata.sorted_tables:
            names = conn.execute(select(table.c.created_by, table.c.updated_by)).all()
            assert set(names) == {(db.SAMPLE_DATA, db.SAMPLE_DATA)}


def test_command_refuses_a_database_url_and_changes_nothing(engine, monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DB")
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pw@nowhere.invalid/db")
    monkeypatch.setattr(seed, "load_dotenv", lambda: None)
    with pytest.raises(SystemExit, match="Refusing"):
        seed.main()
    assert count(engine, db.organizations) == 0
