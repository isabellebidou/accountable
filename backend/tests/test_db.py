import os
from datetime import date

import pytest
from sqlalchemy import insert, text
from sqlalchemy.exc import IntegrityError

from backend import db


def make_org(conn):
    return conn.execute(
        insert(db.organizations).values(name="Acme")
    ).inserted_primary_key[0]


def test_foreign_keys_are_on(engine):
    with engine.connect() as conn:
        assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1


def test_unknown_parent_is_rejected(engine):
    with pytest.raises(IntegrityError), engine.begin() as conn:
        conn.execute(
            insert(db.contacts).values(name="X", status="lead", organization_id=999)
        )


def activity(**kw):
    return {
        "type": "note",
        "description": "d",
        "occurred_at": date(2027, 1, 1),
        "done": False,
    } | kw


def test_activity_needs_exactly_one_parent(engine):
    with engine.begin() as conn:
        org = make_org(conn)
        contact = conn.execute(
            insert(db.contacts).values(name="C", status="lead")
        ).inserted_primary_key[0]
        deal = conn.execute(
            insert(db.deals).values(
                name="D",
                organization_id=org,
                stage="New",
                value=1,
                probability=10,
                position=0,
            )
        ).inserted_primary_key[0]
        conn.execute(insert(db.activities).values(activity(contact_id=contact)))
        conn.execute(insert(db.activities).values(activity(deal_id=deal)))
    for bad in (activity(contact_id=contact, deal_id=deal), activity()):
        with pytest.raises(IntegrityError), engine.begin() as conn:
            conn.execute(insert(db.activities).values(bad))


def test_unknown_stage_is_rejected(engine):
    with pytest.raises(IntegrityError), engine.begin() as conn:
        org = make_org(conn)
        conn.execute(
            insert(db.deals).values(
                name="D",
                organization_id=org,
                stage="Dreaming",
                value=1,
                probability=10,
                position=0,
            )
        )


def test_never_uses_default_database():
    assert db.db_path() != db.DEFAULT_DB
    assert os.environ["ACCOUNTABLE_DB"] != str(db.DEFAULT_DB)
