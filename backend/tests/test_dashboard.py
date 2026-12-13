"""Dashboard figures against a small data set. Today is 2027-01-15, so the window is Aug 2026 to Jan 2027."""

from datetime import date

import pytest

from backend.routers.dashboard import month_keys


def add_deal(make, org, name, stage, value, close, prob=None, contact=None):
    body = {"close_date": close} | ({"probability": prob} if prob is not None else {})
    return make.deal(org, contact, name=name, stage=stage, value=value, **body)


@pytest.fixture
def data(client, make):
    org = make.org()
    pat = make.contact(org)
    # won deals: first day of the window, last day of the window, one day before the window, one in the middle
    add_deal(make, org, "won-first-day", "Won", 1000, "2026-08-01", contact=pat)
    add_deal(make, org, "won-last-day", "Won", 2000, "2027-01-31", contact=pat)
    add_deal(make, org, "won-too-early", "Won", 4000, "2026-07-31", contact=pat)
    add_deal(make, org, "won-mid", "Won", 8000, "2026-11-15", contact=pat)
    add_deal(make, org, "won-mid-2", "Won", 16000, "2026-11-30", contact=pat)
    # open deals, and a lost one that must not count anywhere
    add_deal(make, org, "new", "New", 10000, "2027-03-01", contact=pat)  # 10%
    add_deal(
        make, org, "qualified", "Qualified", 20000, "2027-03-01", contact=pat
    )  # 25%
    add_deal(make, org, "proposal", "Proposal", 40000, "2027-03-01")  # 50%, no contact
    add_deal(
        make, org, "negotiation", "Negotiation", 80000, "2027-03-01", contact=pat
    )  # 75%
    add_deal(make, org, "lost", "Lost", 99000, "2026-12-01", contact=pat)
    return {"org": org, "contact": pat}


def test_month_keys_cross_the_year():
    assert month_keys(date(2027, 1, 15)) == [
        "2026-08",
        "2026-09",
        "2026-10",
        "2026-11",
        "2026-12",
        "2027-01",
    ]
    assert month_keys(date(2027, 6, 1)) == [
        "2027-01",
        "2027-02",
        "2027-03",
        "2027-04",
        "2027-05",
        "2027-06",
    ]


def test_monthly_revenue_and_counts_use_close_date_and_window(client, data):
    figures = client.get("/api/dashboard").json()
    months = {m["month"]: m for m in figures["months"]}
    assert list(months) == [
        "2026-08",
        "2026-09",
        "2026-10",
        "2026-11",
        "2026-12",
        "2027-01",
    ]
    assert months["2026-08"] == {
        "month": "2026-08",
        "revenue": 1000,
        "deals": 1,
    }  # first day counts
    assert months["2027-01"] == {
        "month": "2027-01",
        "revenue": 2000,
        "deals": 1,
    }  # last day counts
    assert months["2026-11"] == {"month": "2026-11", "revenue": 24000, "deals": 2}
    assert months["2026-09"]["deals"] == 0
    assert (
        figures["revenue_won"] == 1000 + 2000 + 8000 + 16000
    )  # the deal on 31 July is outside
    assert figures["deals_won"] == 4


def test_open_pipeline_and_expected_revenue(client, data):
    figures = client.get("/api/dashboard").json()
    assert figures["open_deals"] == 4
    assert figures["open_pipeline"] == 10000 + 20000 + 40000 + 80000
    assert figures["expected_revenue"] == 1000 + 5000 + 20000 + 60000


def test_value_by_stage(client, data):
    figures = client.get("/api/dashboard").json()
    assert figures["by_stage"] == [
        {"stage": "New", "value": 10000, "count": 1},
        {"stage": "Qualified", "value": 20000, "count": 1},
        {"stage": "Proposal", "value": 40000, "count": 1},
        {"stage": "Negotiation", "value": 80000, "count": 1},
    ]


def test_funnel_counts_each_deal_toward_every_stage_up_to_its_own_and_leaves_lost_out(
    client, data
):
    won_value = 1000 + 2000 + 4000 + 8000 + 16000  # every Won deal, whatever its date
    funnel = {f["stage"]: f for f in client.get("/api/dashboard").json()["funnel"]}
    assert list(funnel) == ["New", "Qualified", "Proposal", "Negotiation", "Won"]
    assert funnel["Won"]["value"] == won_value
    assert funnel["Negotiation"]["value"] == won_value + 80000
    assert funnel["Proposal"]["value"] == won_value + 80000 + 40000
    assert funnel["Qualified"]["value"] == won_value + 80000 + 40000 + 20000
    assert funnel["New"]["value"] == won_value + 80000 + 40000 + 20000 + 10000
    assert funnel["New"]["count"] == 9  # nine deals, the lost one is not among them


def add_follow_up(client, contact, text, follow_up, done=False):
    r = client.post(
        "/api/activities",
        json={
            "type": "call",
            "contact_id": contact["id"],
            "description": text,
            "occurred_at": "2027-01-10",
            "follow_up_date": follow_up,
        },
    )
    assert r.status_code == 201
    if done:
        client.patch(f"/api/activities/{r.json()['id']}/done", json={"done": True})


def test_follow_ups_overdue_first_then_upcoming_and_done_ones_left_out(client, data):
    pat = data["contact"]
    add_follow_up(client, pat, "upcoming-later", "2027-01-25")
    add_follow_up(client, pat, "overdue-recent", "2027-01-14")
    add_follow_up(client, pat, "due-today", "2027-01-15")
    add_follow_up(client, pat, "overdue-old", "2027-01-02")
    add_follow_up(client, pat, "finished", "2027-01-03", done=True)
    items = client.get("/api/dashboard").json()["follow_ups"]
    assert [i["description"] for i in items] == [
        "overdue-old",
        "overdue-recent",
        "due-today",
        "upcoming-later",
    ]
    assert [i["overdue"] for i in items] == [True, True, False, False]
    assert items[0]["record"] == {"kind": "contact", "id": pat["id"], "name": "Pat"}


def test_recent_activity_is_the_latest_ten_and_includes_stage_changes(
    client, make, data
):
    pat, org = data["contact"], data["org"]
    deal = make.deal(org, pat, name="Moving")
    client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": "Qualified", "position": 0}
    )
    for n in range(12):
        client.post(
            "/api/activities",
            json={
                "type": "note",
                "contact_id": pat["id"],
                "description": f"n{n}",
                "occurred_at": f"2027-01-{n + 1:02d}",
            },
        )
    items = client.get("/api/dashboard").json()["recent_activity"]
    assert len(items) == 10
    assert (
        items[0]["description"] == "Moved from New to Qualified"
    )  # logged today, the newest
    assert items[0]["type"] == "stage_change" and items[0]["record"]["kind"] == "deal"
    assert items[0]["record"]["name"] == "Moving"
    assert [i["description"] for i in items[1:4]] == ["n11", "n10", "n9"]


def test_needs_contact_lists_open_and_closed_deals(client, make, data):
    org = data["org"]
    add_deal(make, org, "closed-no-contact", "Won", 500, "2026-12-01")
    names = [x["name"] for x in client.get("/api/dashboard").json()["needs_contact"]]
    assert names == ["proposal", "closed-no-contact"]  # the biggest first


def test_empty_database_gives_zeros(client):
    figures = client.get("/api/dashboard").json()
    assert (
        figures["revenue_won"] == 0
        and figures["open_pipeline"] == 0
        and figures["expected_revenue"] == 0
    )
    assert (
        figures["follow_ups"] == []
        and figures["recent_activity"] == []
        and figures["needs_contact"] == []
    )
    assert len(figures["months"]) == 6 and len(figures["funnel"]) == 5
