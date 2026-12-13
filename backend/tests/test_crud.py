import pytest
from pydantic import ValidationError

from backend.schemas import DealIn


def test_organization_crud(client):
    r = client.post("/api/organizations", json={"name": "Acme", "industry": "Retail"})
    assert r.status_code == 201
    org = r.json()
    assert org["name"] == "Acme" and org["contact_count"] == 0
    assert client.get(f"/api/organizations/{org['id']}").json()["industry"] == "Retail"
    r = client.put(
        f"/api/organizations/{org['id']}",
        json={"name": "Acme Ltd", "website": "acme.com"},
    )
    assert r.json()["name"] == "Acme Ltd" and r.json()["industry"] is None
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404


def test_organization_validation_and_missing(client):
    assert client.post("/api/organizations", json={}).status_code == 422
    assert client.post("/api/organizations", json={"name": "   "}).status_code == 422
    assert client.put("/api/organizations/999", json={"name": "x"}).status_code == 404
    assert client.delete("/api/organizations/999").status_code == 404
    assert client.get("/api/organizations/999/impact").status_code == 404


def test_deal_value_and_probability_limits():
    base = {"name": "D", "organization_id": 1, "stage": "New", "value": 10}
    DealIn(**base)
    for bad in (
        {"value": -1},
        {"probability": -1},
        {"probability": 101},
        {"stage": "Dreaming"},
    ):
        with pytest.raises(ValidationError):
            DealIn(**(base | bad))


def test_contact_crud(client, make):
    org = make.org()
    r = client.post(
        "/api/contacts",
        json={
            "name": "Ana",
            "status": "customer",
            "organization_id": org["id"],
            "email": "ana@acme.com",
        },
    )
    assert r.status_code == 201
    contact = r.json()
    assert contact["organization_name"] == "Acme"
    r = client.put(
        f"/api/contacts/{contact['id']}", json={"name": "Ana B", "status": "qualified"}
    )
    assert r.json()["name"] == "Ana B" and r.json()["organization_name"] is None
    assert client.get(f"/api/contacts/{contact['id']}").json()["status"] == "qualified"
    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404


def test_contact_validation(client):
    assert client.post("/api/contacts", json={"name": "A"}).status_code == 422
    assert client.post("/api/contacts", json={"status": "lead"}).status_code == 422
    assert (
        client.post("/api/contacts", json={"name": "A", "status": "friend"}).status_code
        == 422
    )
    assert (
        client.post(
            "/api/contacts",
            json={"name": "A", "status": "lead", "email": "not-an-email"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/contacts", json={"name": "A", "status": "lead", "organization_id": 99}
        ).status_code
        == 422
    )
    assert (
        client.put("/api/contacts/99", json={"name": "A", "status": "lead"}).status_code
        == 404
    )
    assert client.get("/api/contacts/99/impact").status_code == 404


def test_deal_crud_and_defaults(client, make):
    org = make.org()
    deal = make.deal(org, stage="Proposal", value=5000)
    assert (
        deal["probability"] == 50
        and deal["late"] is False
        and deal["needs_contact"] is True
    )
    r = client.put(
        f"/api/deals/{deal['id']}",
        json={
            "name": "Renamed",
            "organization_id": org["id"],
            "stage": "Proposal",
            "value": 7000,
            "close_date": "2027-01-01",
        },
    )
    assert r.status_code == 200
    body = r.json()
    assert body["name"] == "Renamed" and body["value"] == 7000
    assert body["late"] is True  # open and before today (2027-01-15)
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404


def test_deal_validation(client, make):
    org = make.org()
    ok = {"name": "D", "organization_id": org["id"], "stage": "New", "value": 1}
    assert (
        client.post(
            "/api/deals", json={k: v for k, v in ok.items() if k != "name"}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/deals", json={k: v for k, v in ok.items() if k != "organization_id"}
        ).status_code
        == 422
    )
    assert client.post("/api/deals", json=ok | {"value": -5}).status_code == 422
    assert client.post("/api/deals", json=ok | {"probability": 101}).status_code == 422
    assert (
        client.post("/api/deals", json=ok | {"organization_id": 99}).status_code == 422
    )
    assert client.put("/api/deals/99", json=ok).status_code == 404
    deal = make.deal(org)
    assert (
        client.put(
            f"/api/deals/{deal['id']}",
            json={k: v for k, v in ok.items() if k != "organization_id"},
        ).status_code
        == 422
    )


def test_deal_contact_must_belong_to_organization(client, make):
    acme, other = make.org("Acme"), make.org("Other")
    pat = make.contact(acme)
    stranger = make.contact(other, name="Sam")
    ok = {"name": "D", "organization_id": acme["id"], "stage": "New", "value": 1}
    assert (
        client.post("/api/deals", json=ok | {"contact_id": stranger["id"]}).status_code
        == 422
    )
    deal = make.deal(acme, pat)
    assert (
        client.put(
            f"/api/deals/{deal['id']}", json=ok | {"contact_id": stranger["id"]}
        ).status_code
        == 422
    )


def test_changing_organization_clears_main_contact_that_no_longer_fits(client, make):
    acme, other = make.org("Acme"), make.org("Other")
    pat = make.contact(acme)
    deal = make.deal(acme, pat)
    body = {
        "name": "Deal",
        "organization_id": other["id"],
        "contact_id": pat["id"],
        "stage": "New",
        "value": 1000,
    }
    r = client.put(f"/api/deals/{deal['id']}", json=body)
    assert r.status_code == 200
    assert r.json()["contact_id"] is None and r.json()["needs_contact"] is True
