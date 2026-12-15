from fastapi.testclient import TestClient

from backend.tests.conftest import TODAY, signed_in


def deal_body(org, contact=None, **kw):
    body = {
        "name": "Deal",
        "organization_id": org["id"],
        "contact_id": contact["id"] if contact else None,
        "stage": "New",
        "value": 1000,
    }
    return body | kw


def test_moving_a_contact_clears_them_from_the_old_organizations_deals(client, make):
    acme, other = make.org("Acme"), make.org("Other")
    pat = make.contact(acme)
    deal = make.deal(acme, pat)
    body = {"name": "Pat", "status": "lead", "organization_id": acme["id"]}
    client.put(f"/api/contacts/{pat['id']}", json=body)
    assert client.get(f"/api/deals/{deal['id']}").json()["contact_id"] == pat["id"]
    client.put(
        f"/api/contacts/{pat['id']}", json=body | {"organization_id": other["id"]}
    )
    after = client.get(f"/api/deals/{deal['id']}").json()
    assert after["contact_id"] is None and after["needs_contact"] is True


def test_blank_close_date_on_a_closed_deal_keeps_the_recorded_one(client, make):
    org = make.org()
    deal = make.deal(org, stage="Won", close_date="2026-11-03")
    r = client.put(
        f"/api/deals/{deal['id']}", json=deal_body(org, stage="Won", close_date=None)
    )
    assert r.json()["close_date"] == "2026-11-03"


def test_blank_close_date_on_an_open_deal_is_cleared(client, make):
    org = make.org()
    deal = make.deal(org, close_date="2027-03-01")
    r = client.put(f"/api/deals/{deal['id']}", json=deal_body(org, close_date=None))
    assert r.json()["close_date"] is None


def test_probability_typed_with_a_stage_change_is_kept(client, make):
    org = make.org()
    deal = make.deal(org)
    r = client.put(
        f"/api/deals/{deal['id']}",
        json=deal_body(org, stage="Proposal", probability=90),
    )
    assert r.json()["stage"] == "Proposal" and r.json()["probability"] == 90
    r = client.put(
        f"/api/deals/{deal['id']}", json=deal_body(org, stage="Won", probability=None)
    )
    assert (
        r.json()["probability"] == 100 and r.json()["close_date"] == TODAY.isoformat()
    )


def test_very_large_value_is_rejected(client, make):
    org = make.org()
    assert (
        client.post("/api/deals", json=deal_body(org, value=10**20)).status_code == 422
    )


def test_only_local_host_names_are_served(client):
    assert (
        client.get("/api/contacts", headers={"Host": "evil.example"}).status_code == 400
    )
    assert (
        client.get("/api/contacts", headers={"Host": "localhost:8000"}).status_code
        == 200
    )


def test_local_address_with_port_is_served(test_db):
    from backend.main import app

    with TestClient(app, base_url="http://127.0.0.1:8000", headers=signed_in()) as c:
        assert c.get("/api/health").status_code == 200
