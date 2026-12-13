from backend.tests.conftest import TODAY


def column(client, stage):
    deals = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    return [d["name"] for d in sorted(deals, key=lambda d: d["position"])]


def positions(client, stage):
    return sorted(
        d["position"] for d in client.get("/api/deals").json() if d["stage"] == stage
    )


def timeline(engine, deal_id):
    from sqlalchemy import select

    from backend import db

    with engine.connect() as conn:
        rows = (
            conn.execute(
                select(db.activities.c.description).where(
                    db.activities.c.deal_id == deal_id,
                    db.activities.c.type == "stage_change",
                )
            )
            .scalars()
            .all()
        )
    return list(rows)


def board(make):
    org = make.org()
    a, b, c = (make.deal(org, name=n, stage="New") for n in "ABC")
    x, y = (make.deal(org, name=n, stage="Qualified") for n in "XY")
    return a, b, c, x, y


def test_new_deal_goes_to_end_of_column(client, make):
    board(make)
    assert column(client, "New") == ["A", "B", "C"]
    assert positions(client, "New") == [0, 1, 2]


def test_move_between_columns(client, make, engine):
    _a, b, _c, _x, _y = board(make)
    r = client.post(
        f"/api/deals/{b['id']}/move", json={"stage": "Qualified", "position": 1}
    )
    assert r.status_code == 200
    assert r.json()["stage"] == "Qualified" and r.json()["probability"] == 25
    assert column(client, "New") == ["A", "C"] and positions(client, "New") == [0, 1]
    assert column(client, "Qualified") == ["X", "B", "Y"] and positions(
        client, "Qualified"
    ) == [0, 1, 2]
    assert timeline(engine, b["id"]) == ["Moved from New to Qualified"]


def test_move_to_won_and_lost_sets_close_date(client, make):
    a, *_ = board(make)
    r = client.post(f"/api/deals/{a['id']}/move", json={"stage": "Won", "position": 0})
    assert (
        r.json()["close_date"] == TODAY.isoformat() and r.json()["probability"] == 100
    )
    assert r.json()["late"] is False
    r = client.post(f"/api/deals/{a['id']}/move", json={"stage": "Lost", "position": 0})
    assert r.json()["close_date"] == TODAY.isoformat() and r.json()["probability"] == 0


def test_move_within_column_changes_only_order(client, make, engine):
    _a, _b, c, *_ = board(make)
    r = client.post(f"/api/deals/{c['id']}/move", json={"stage": "New", "position": 0})
    assert r.json()["probability"] == 10
    assert column(client, "New") == ["C", "A", "B"] and positions(client, "New") == [
        0,
        1,
        2,
    ]
    client.post(f"/api/deals/{c['id']}/move", json={"stage": "New", "position": 2})
    assert column(client, "New") == ["A", "B", "C"]
    assert timeline(engine, c["id"]) == []


def test_move_keeps_hand_set_probability_within_column(client, make):
    org = make.org()
    deal = make.deal(org, probability=33)
    r = client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": "New", "position": 0}
    )
    assert r.json()["probability"] == 33


def test_move_into_empty_column(client, make):
    a, *_ = board(make)
    client.post(
        f"/api/deals/{a['id']}/move", json={"stage": "Negotiation", "position": 0}
    )
    assert column(client, "Negotiation") == ["A"]
    assert column(client, "New") == ["B", "C"] and positions(client, "New") == [0, 1]


def test_move_rejects_bad_input(client, make):
    a, *_ = board(make)
    url = f"/api/deals/{a['id']}/move"
    assert (
        client.post(url, json={"stage": "Dreaming", "position": 0}).status_code == 422
    )
    assert client.post(url, json={"stage": "New", "position": -1}).status_code == 422
    assert (
        client.post(url, json={"stage": "Qualified", "position": 9}).status_code == 422
    )
    assert client.post(url, json={"stage": "New"}).status_code == 422
    assert (
        client.post(
            "/api/deals/999/move", json={"stage": "New", "position": 0}
        ).status_code
        == 404
    )
    assert column(client, "New") == ["A", "B", "C"]


def test_stage_change_through_edit_form_matches_a_move(client, make, engine):
    org = make.org()
    a = make.deal(org, name="A", stage="New", close_date="2027-06-01")
    make.deal(org, name="B", stage="Proposal")
    body = {
        "name": "A",
        "organization_id": org["id"],
        "stage": "Proposal",
        "value": 1000,
        "close_date": "2027-06-01",
    }
    r = client.put(f"/api/deals/{a['id']}", json=body)
    assert r.status_code == 200
    assert r.json()["probability"] == 50
    assert column(client, "Proposal") == ["B", "A"] and column(client, "New") == []
    assert timeline(engine, a["id"]) == ["Moved from New to Proposal"]
    body["stage"] = "Won"
    r = client.put(f"/api/deals/{a['id']}", json=body)
    assert (
        r.json()["close_date"] == TODAY.isoformat() and r.json()["probability"] == 100
    )


def test_hand_set_probability_survives_an_edit_that_keeps_the_stage(client, make):
    org = make.org()
    deal = make.deal(org, stage="Proposal")
    body = {
        "name": "Deal",
        "organization_id": org["id"],
        "stage": "Proposal",
        "value": 1000,
        "probability": 62,
    }
    assert client.put(f"/api/deals/{deal['id']}", json=body).json()["probability"] == 62
    body.pop("probability")
    assert client.put(f"/api/deals/{deal['id']}", json=body).json()["probability"] == 62
