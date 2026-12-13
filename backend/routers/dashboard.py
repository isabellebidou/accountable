from datetime import date
from typing import TypedDict

from fastapi import APIRouter
from sqlalchemy import select

from .. import db, rules

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])
d, c, a, o = db.deals, db.contacts, db.activities, db.organizations

FUNNEL_STAGES = rules.STAGES[:5]  # New to Won, Lost left out
MONTHS = 6


def month_keys(today: date) -> list[str]:
    """The current month and the five before it, oldest first, as YYYY-MM."""
    keys = []
    year, month = today.year, today.month
    for _ in range(MONTHS):
        keys.append(f"{year:04d}-{month:02d}")
        year, month = (year, month - 1) if month > 1 else (year - 1, 12)
    return keys[::-1]


class Month(TypedDict):
    month: str
    revenue: int
    deals: int


def won_by_month(deals: list[dict], today: date) -> list[Month]:
    """Won deals count in the month of their close date, over the last 6 months."""
    won = [x for x in deals if x["stage"] == "Won" and x["close_date"] is not None]
    months: list[Month] = []
    for key in month_keys(today):
        values = [x["value"] for x in won if x["close_date"].strftime("%Y-%m") == key]
        months.append({"month": key, "revenue": sum(values), "deals": len(values)})
    return months


def record_label(row: dict) -> dict:
    """The contact or deal an activity belongs to, for linking."""
    if row["deal_id"] is not None:
        return {"kind": "deal", "id": row["deal_id"], "name": row["deal_name"]}
    return {"kind": "contact", "id": row["contact_id"], "name": row["contact_name"]}


def compute(conn, today: date) -> dict:
    deals = [
        dict(r)
        for r in conn.execute(
            select(d, o.c.name.label("organization_name")).select_from(
                d.outerjoin(o, d.c.organization_id == o.c.id)
            )
        ).mappings()
    ]

    months = won_by_month(deals, today)

    open_deals = [x for x in deals if rules.is_open(x["stage"])]
    by_stage = [
        {
            "stage": s,
            "value": sum(x["value"] for x in open_deals if x["stage"] == s),
            "count": sum(1 for x in open_deals if x["stage"] == s),
        }
        for s in rules.OPEN_STAGES
    ]

    # a deal counts toward its own stage and every earlier one, since the path is not recorded
    funnel = []
    for i, stage in enumerate(FUNNEL_STAGES):
        reached = [x for x in deals if x["stage"] in FUNNEL_STAGES[i:]]
        funnel.append(
            {
                "stage": stage,
                "value": sum(x["value"] for x in reached),
                "count": len(reached),
            }
        )

    activity_rows = [
        dict(r)
        for r in conn.execute(
            select(a, d.c.name.label("deal_name"), c.c.name.label("contact_name"))
            .select_from(
                a.outerjoin(d, a.c.deal_id == d.c.id).outerjoin(
                    c, a.c.contact_id == c.c.id
                )
            )
            .order_by(a.c.occurred_at.desc(), a.c.id.desc())
        ).mappings()
    ]

    def item(row: dict) -> dict:
        return {
            "id": row["id"],
            "type": row["type"],
            "description": row["description"],
            "occurred_at": row["occurred_at"],
            "follow_up_date": row["follow_up_date"],
            "done": row["done"],
            "overdue": rules.is_overdue(row["follow_up_date"], row["done"], today),
            "record": record_label(row),
        }

    follow_ups = sorted(
        (
            item(r)
            for r in activity_rows
            if r["follow_up_date"] is not None
            and not r["done"]
            and r["type"] != "stage_change"
        ),
        key=lambda x: (
            x["follow_up_date"],
            x["id"],
        ),  # overdue dates are the earliest, so they come first
    )

    return {
        "today": today,
        "revenue_won": sum(m["revenue"] for m in months),
        "deals_won": sum(m["deals"] for m in months),
        "open_deals": len(open_deals),
        "open_pipeline": sum(x["value"] for x in open_deals),
        "expected_revenue": sum(
            x["value"] * x["probability"] / 100 for x in open_deals
        ),
        "months": months,
        "by_stage": by_stage,
        "funnel": funnel,
        "follow_ups": follow_ups,
        "recent_activity": [item(r) for r in activity_rows[:10]],
        "needs_contact": [
            {
                "id": x["id"],
                "name": x["name"],
                "organization_name": x["organization_name"],
                "stage": x["stage"],
                "value": x["value"],
            }
            for x in sorted(deals, key=lambda x: (-x["value"], x["id"]))
            if rules.needs_contact(x["contact_id"])
        ],
    }


@router.get("")
def dashboard():
    with db.get_engine().connect() as conn:
        return compute(conn, rules.today())
