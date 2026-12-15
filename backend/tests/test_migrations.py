import sqlite3

from sqlalchemy import inspect, select, text

from backend import db

OLD_SCHEMA = """
CREATE TABLE organizations (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL,
    website VARCHAR, industry VARCHAR, notes TEXT);
CREATE TABLE contacts (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL, email VARCHAR,
    phone VARCHAR, job_title VARCHAR, status VARCHAR NOT NULL,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL);
CREATE TABLE deals (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL,
    organization_id INTEGER REFERENCES organizations(id) ON DELETE SET NULL,
    contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
    stage VARCHAR NOT NULL, value INTEGER NOT NULL, probability INTEGER NOT NULL,
    close_date DATE, position INTEGER NOT NULL);
CREATE TABLE activities (id INTEGER PRIMARY KEY, type VARCHAR NOT NULL,
    contact_id INTEGER REFERENCES contacts(id) ON DELETE CASCADE,
    deal_id INTEGER REFERENCES deals(id) ON DELETE CASCADE,
    description TEXT NOT NULL, occurred_at DATE NOT NULL, follow_up_date DATE,
    done BOOLEAN NOT NULL);
INSERT INTO organizations (id, name) VALUES (1, 'Old Org');
INSERT INTO contacts (id, name, status, organization_id) VALUES (1, 'Old Contact', 'lead', 1);
INSERT INTO deals VALUES (1, 'Old Deal', 1, 1, 'New', 5, 10, NULL, 0);
INSERT INTO activities VALUES (1, 'note', 1, NULL, 'old note', '2026-01-01', NULL, 0);
INSERT INTO activities VALUES (2, 'note', NULL, 1, 'old deal note', '2026-01-02', NULL, 0);
"""


def test_new_file_gets_every_table_with_who_columns(engine):
    inspector = inspect(engine)
    for table in db.metadata.sorted_tables:
        names = {c["name"] for c in inspector.get_columns(table.name)}
        assert {"created_by", "updated_by"} <= names
    assert inspector.has_table("alembic_version")


def test_old_database_keeps_its_rows_and_shows_sample_data(engine):
    engine.dispose()
    path = db.db_path()
    path.unlink()
    raw = sqlite3.connect(path)
    raw.executescript(OLD_SCHEMA)
    raw.close()

    new_engine, is_new = db.init_db()

    assert not is_new
    with new_engine.connect() as conn:
        for table in db.metadata.sorted_tables:
            rows = conn.execute(select(table)).mappings().all()
            assert rows
            assert {r["created_by"] for r in rows} == {db.SAMPLE_DATA}
            assert {r["updated_by"] for r in rows} == {db.SAMPLE_DATA}
        assert conn.scalar(select(db.activities.c.id).where(db.activities.c.id == 2))
    db.init_db()  # a second start changes nothing


def test_row_level_security_step_does_nothing_on_sqlite(engine):
    with engine.connect() as conn:
        assert conn.scalar(text("select version_num from alembic_version")) == "0003"
