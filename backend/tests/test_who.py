from backend.tests.conftest import signed_in

ANA = "ana@example.com"
BEN = "ben@example.com"


def who(record) -> tuple[str, str]:
    return record["created_by"], record["updated_by"]


def create(client, path, body, email=ANA):
    r = client.post(path, json=body, headers=signed_in(email))
    assert r.status_code == 201, r.text
    return r.json()


def deal_body(org, **kw):
    return {"name": "D", "organization_id": org["id"], "stage": "New", "value": 1} | kw


def test_create_sets_both_names_on_every_record_type(client):
    org = create(client, "/api/organizations", {"name": "O"})
    contact = create(
        client,
        "/api/contacts",
        {"name": "C", "status": "lead", "organization_id": org["id"]},
    )
    deal = create(client, "/api/deals", deal_body(org))
    note = create(
        client,
        "/api/activities",
        {
            "type": "note",
            "deal_id": deal["id"],
            "description": "x",
            "occurred_at": "2027-01-01",
        },
    )
    for record in (org, contact, deal, note):
        assert who(record) == ("ana@example.com", "ana@example.com")


def test_form_save_sets_the_changer_only(client):
    org = create(client, "/api/organizations", {"name": "O"})
    contact = create(client, "/api/contacts", {"name": "C", "status": "lead"})
    deal = create(client, "/api/deals", deal_body(org))
    note = create(
        client,
        "/api/activities",
        {
            "type": "note",
            "contact_id": contact["id"],
            "description": "x",
            "occurred_at": "2027-01-01",
        },
    )
    saves = [
        (f"/api/organizations/{org['id']}", {"name": "O2"}),
        (f"/api/contacts/{contact['id']}", {"name": "C2", "status": "lead"}),
        (f"/api/deals/{deal['id']}", deal_body(org, name="D2")),
        (
            f"/api/activities/{note['id']}",
            {
                "type": "note",
                "contact_id": contact["id"],
                "description": "y",
                "occurred_at": "2027-01-01",
            },
        ),
    ]
    for path, body in saves:
        r = client.put(path, json=body, headers=signed_in(BEN))
        assert who(r.json()) == ("ana@example.com", "ben@example.com"), path


def test_stage_move_names_the_mover_on_the_deal_and_its_log_entry(client):
    org = create(client, "/api/organizations", {"name": "O"})
    deal = create(client, "/api/deals", deal_body(org))
    moved = client.post(
        f"/api/deals/{deal['id']}/move",
        json={"stage": "Proposal", "position": 0},
        headers=signed_in(BEN),
    ).json()
    assert who(moved) == ("ana@example.com", "ben@example.com")
    log = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert [who(e) for e in log] == [("ben@example.com", "ben@example.com")]


def test_done_and_reopen_set_the_changer(client):
    contact = create(client, "/api/contacts", {"name": "C", "status": "lead"})
    body = {
        "type": "call",
        "contact_id": contact["id"],
        "description": "x",
        "occurred_at": "2027-01-01",
        "follow_up_date": "2027-02-01",
    }
    note = create(client, "/api/activities", body)
    for done, by, email in (
        (True, BEN, "ben@example.com"),
        (False, ANA, "ana@example.com"),
    ):
        r = client.patch(
            f"/api/activities/{note['id']}/done",
            json={"done": done},
            headers=signed_in(email),
        )
        assert r.json()["updated_by"] == email


def test_reordering_and_knock_on_changes_leave_other_records_alone(client):
    org = create(client, "/api/organizations", {"name": "O"})
    other = create(client, "/api/organizations", {"name": "P"})
    contact = create(
        client,
        "/api/contacts",
        {"name": "C", "status": "lead", "organization_id": org["id"]},
    )
    first = create(client, "/api/deals", deal_body(org, contact_id=contact["id"]))
    second = create(client, "/api/deals", deal_body(org, name="E"))
    third = create(client, "/api/deals", deal_body(org, name="F"))
    client.post(
        f"/api/deals/{third['id']}/move",
        json={"stage": "New", "position": 0},
        headers=signed_in(BEN),
    )
    client.put(
        f"/api/contacts/{contact['id']}",
        json={"name": "C", "status": "lead", "organization_id": other["id"]},
        headers=signed_in(BEN),
    )
    client.post(
        f"/api/deals/{second['id']}/move",
        json={"stage": "Won", "position": 0},
        headers=signed_in(BEN),
    )
    assert (
        who(client.get(f"/api/deals/{first['id']}").json()) == ("ana@example.com",) * 2
    )
    assert (
        who(client.get(f"/api/deals/{third['id']}").json()) == ("ana@example.com",) * 2
    )
    assert (
        client.get(f"/api/deals/{second['id']}").json()["updated_by"]
        == "ben@example.com"
    )


def test_names_sent_in_a_request_are_ignored(client):
    body = {
        "name": "O",
        "created_by": "evil@example.com",
        "updated_by": "evil@example.com",
    }
    org = create(client, "/api/organizations", body)
    assert who(org) == ("ana@example.com", "ana@example.com")
    r = client.put(f"/api/organizations/{org['id']}", json=body, headers=signed_in(BEN))
    assert who(r.json()) == ("ana@example.com", "ben@example.com")
