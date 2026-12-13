import pytest
from sqlalchemy import event, func, select

from backend import db


def count(engine, table):
    with engine.connect() as conn:
        return conn.scalar(select(func.count()).select_from(table))


def test_delete_organization_keeps_contacts_deals_and_activities(client, make, engine):
    org = make.org()
    pat = make.contact(org)
    deal = make.deal(org, pat)
    make.activity(contact_id=pat["id"])
    make.activity(deal_id=deal["id"])
    impact = client.get(f"/api/organizations/{org['id']}/impact").json()
    assert impact == {"name": "Acme", "contacts": 1, "deals": 1}
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/contacts/{pat['id']}").json()["organization_id"] is None
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["organization_id"] is None and kept["organization_name"] is None
    assert count(engine, db.activities) == 2


def test_delete_contact_removes_its_activities_and_keeps_deals(client, make, engine):
    org = make.org()
    pat = make.contact(org)
    deal = make.deal(org, pat)
    make.activity(contact_id=pat["id"])
    make.activity(contact_id=pat["id"], type="call")
    make.activity(deal_id=deal["id"])
    assert client.get(f"/api/contacts/{pat['id']}/impact").json() == {
        "name": "Pat",
        "activities": 2,
        "deals": 1,
    }
    assert client.delete(f"/api/contacts/{pat['id']}").status_code == 204
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["contact_id"] is None and kept["needs_contact"] is True
    assert count(engine, db.activities) == 1


def test_delete_deal_removes_its_activities(client, make, engine):
    org = make.org()
    pat = make.contact(org)
    deal = make.deal(org, pat)
    make.activity(deal_id=deal["id"])
    make.activity(contact_id=pat["id"])
    assert client.get(f"/api/deals/{deal['id']}/impact").json() == {
        "name": "Deal",
        "activities": 1,
    }
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert count(engine, db.activities) == 1
    assert client.get(f"/api/contacts/{pat['id']}").status_code == 200


@pytest.mark.parametrize("kind", ["contact", "organization", "deal"])
def test_failure_part_way_changes_nothing(client, make, engine, kind):
    org = make.org()
    pat = make.contact(org)
    deal = make.deal(org, pat)
    make.activity(contact_id=pat["id"])
    make.activity(deal_id=deal["id"])
    target = {
        "contact": ("contacts", pat),
        "organization": ("organizations", org),
        "deal": ("deals", deal),
    }[kind]

    def explode(conn, cursor, statement, *args):
        if statement.startswith(f"DELETE FROM {target[0]}"):
            raise RuntimeError("boom")

    live = db.get_engine()  # the app opened its own engine on the same file
    event.listen(live, "before_cursor_execute", explode)
    try:
        with pytest.raises(RuntimeError):
            client.delete(f"/api/{target[0]}/{target[1]['id']}")
    finally:
        event.remove(live, "before_cursor_execute", explode)

    assert count(engine, db.activities) == 2
    assert (
        client.get(f"/api/contacts/{pat['id']}").json()["organization_id"] == org["id"]
    )
    assert client.get(f"/api/deals/{deal['id']}").json()["contact_id"] == pat["id"]
    assert client.get(f"/api/deals/{deal['id']}").json()["organization_id"] == org["id"]
