base = {"type": "note", "description": "Spoke briefly", "occurred_at": "2027-01-10"}


def test_activity_needs_exactly_one_parent(client, make):
    org = make.org()
    pat = make.contact(org)
    deal = make.deal(org, pat)
    assert (
        client.post(
            "/api/activities", json=base | {"contact_id": pat["id"]}
        ).status_code
        == 201
    )
    assert (
        client.post("/api/activities", json=base | {"deal_id": deal["id"]}).status_code
        == 201
    )
    both = client.post(
        "/api/activities", json=base | {"contact_id": pat["id"], "deal_id": deal["id"]}
    )
    assert both.status_code == 422
    assert client.post("/api/activities", json=base).status_code == 422
    assert (
        client.post("/api/activities", json=base | {"contact_id": 999}).status_code
        == 422
    )
    assert (
        client.post("/api/activities", json=base | {"deal_id": 999}).status_code == 422
    )


def test_activity_validation_and_missing(client, make):
    pat = make.contact()
    ok = base | {"contact_id": pat["id"]}
    assert (
        client.post("/api/activities", json=ok | {"type": "meeting"}).status_code == 422
    )
    assert (
        client.post("/api/activities", json=ok | {"description": ""}).status_code == 422
    )
    assert (
        client.post(
            "/api/activities", json={k: v for k, v in ok.items() if k != "occurred_at"}
        ).status_code
        == 422
    )
    assert client.get("/api/activities/999").status_code == 404
    assert client.put("/api/activities/999", json=ok).status_code == 404
    assert client.delete("/api/activities/999").status_code == 404


def test_activity_crud(client, make):
    pat = make.contact()
    created = client.post(
        "/api/activities",
        json=base | {"contact_id": pat["id"], "follow_up_date": "2027-01-20"},
    ).json()
    assert created["done"] is False and created["follow_up_date"] == "2027-01-20"
    r = client.put(
        f"/api/activities/{created['id']}",
        json=base | {"contact_id": pat["id"], "description": "Edited", "type": "call"},
    )
    assert (
        r.json()["description"] == "Edited"
        and r.json()["type"] == "call"
        and r.json()["follow_up_date"] is None
    )
    assert client.delete(f"/api/activities/{created['id']}").status_code == 204
    assert client.get(f"/api/activities/{created['id']}").status_code == 404


def test_stage_change_entries_are_system_only(client, make):
    org = make.org()
    deal = make.deal(org)
    assert (
        client.post(
            "/api/activities",
            json=base | {"type": "stage_change", "deal_id": deal["id"]},
        ).status_code
        == 422
    )
    client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": "Qualified", "position": 0}
    )
    entry = client.get(f"/api/deals/{deal['id']}/timeline").json()[0]
    assert (
        entry["type"] == "stage_change"
        and entry["description"] == "Moved from New to Qualified"
    )
    body = base | {"deal_id": deal["id"]}
    assert client.put(f"/api/activities/{entry['id']}", json=body).status_code == 422
    assert (
        client.patch(
            f"/api/activities/{entry['id']}/done", json={"done": True}
        ).status_code
        == 422
    )
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 422
    assert client.get(f"/api/activities/{entry['id']}").status_code == 200


def test_follow_up_can_be_marked_done_and_undone(client, make):
    pat = make.contact()
    with_follow = client.post(
        "/api/activities",
        json=base | {"contact_id": pat["id"], "follow_up_date": "2027-01-20"},
    ).json()
    without = client.post(
        "/api/activities", json=base | {"contact_id": pat["id"]}
    ).json()
    url = f"/api/activities/{with_follow['id']}/done"
    assert client.patch(url, json={"done": True}).json()["done"] is True
    assert client.patch(url, json={"done": False}).json()["done"] is False
    assert (
        client.patch(
            f"/api/activities/{without['id']}/done", json={"done": True}
        ).status_code
        == 422
    )


def test_timelines_are_newest_first(client, make):
    org = make.org()
    pat = make.contact(org)
    deal = make.deal(org, pat)
    for day, text in (
        ("2027-01-05", "old"),
        ("2027-01-12", "new"),
        ("2027-01-08", "middle"),
    ):
        client.post(
            "/api/activities",
            json=base
            | {"deal_id": deal["id"], "occurred_at": day, "description": text},
        )
        client.post(
            "/api/activities",
            json=base
            | {"contact_id": pat["id"], "occurred_at": day, "description": text},
        )
    for url in (
        f"/api/deals/{deal['id']}/timeline",
        f"/api/contacts/{pat['id']}/timeline",
    ):
        dates = [e["occurred_at"] for e in client.get(url).json()]
        assert dates == sorted(dates, reverse=True)
    assert [
        e["description"] for e in client.get(f"/api/deals/{deal['id']}/timeline").json()
    ] == ["new", "middle", "old"]
    assert client.get("/api/deals/999/timeline").status_code == 404
    assert client.get("/api/contacts/999/timeline").status_code == 404


def test_contact_timeline_includes_activities_on_their_deals(client, make):
    org = make.org()
    pat, other = make.contact(org), make.contact(org, name="Sam")
    mine = make.deal(org, pat, name="Mine")
    theirs = make.deal(org, other, name="Theirs")
    client.post(
        "/api/activities",
        json=base | {"contact_id": pat["id"], "description": "direct"},
    )
    client.post(
        "/api/activities",
        json=base | {"deal_id": mine["id"], "description": "on my deal"},
    )
    client.post(
        "/api/activities",
        json=base | {"deal_id": theirs["id"], "description": "not mine"},
    )
    client.post(
        f"/api/deals/{mine['id']}/move", json={"stage": "Qualified", "position": 0}
    )
    items = {
        e["description"]: e
        for e in client.get(f"/api/contacts/{pat['id']}/timeline").json()
    }
    assert set(items) == {"direct", "on my deal", "Moved from New to Qualified"}
    assert items["on my deal"]["deal_name"] == "Mine"
    assert items["direct"]["deal_name"] is None


def test_overdue_flag_on_timeline_entries(client, make):
    pat = make.contact()
    client.post(
        "/api/activities",
        json=base
        | {
            "contact_id": pat["id"],
            "follow_up_date": "2027-01-14",
            "description": "late",
        },
    )
    client.post(
        "/api/activities",
        json=base
        | {
            "contact_id": pat["id"],
            "follow_up_date": "2027-01-15",
            "description": "today",
        },
    )
    items = {
        e["description"]: e
        for e in client.get(f"/api/contacts/{pat['id']}/timeline").json()
    }
    assert items["late"]["overdue"] is True
    assert items["today"]["overdue"] is False
