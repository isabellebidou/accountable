import os
import random
from datetime import date, timedelta

from dotenv import load_dotenv
from sqlalchemy import Connection, Engine, func, insert, select

from . import db, rules

ORGS = [
    ("Northwind Logistics", "northwindlogistics.com", "Logistics"),
    ("Harbor Health Group", "harborhealth.org", "Healthcare"),
    ("Brightside Retail", "brightsideretail.com", "Retail"),
    ("Kestrel Software", "kestrelsoft.io", "Software"),
    ("Alder Manufacturing", "aldermfg.com", "Manufacturing"),
    ("Meridian Capital", "meridiancapital.com", "Finance"),
    ("Cedar Valley College", "cedarvalley.edu", "Education"),
    ("Solstice Energy", "solsticeenergy.com", "Energy"),
    ("Tidewater Foods", "tidewaterfoods.com", "Retail"),
    ("Lumen Analytics", "lumenanalytics.io", "Software"),
    ("Granite Peak Insurance", "granitepeak.com", "Finance"),
]

# name, job title, status, organization index
CONTACTS = [
    ("Priya Raman", "Operations Director", "customer", 0),
    ("Tom Becker", "Fleet Manager", "qualified", 0),
    ("Elena Ruiz", "Procurement Lead", "lead", 0),
    ("Dr. Marcus Hale", "Chief Medical Officer", "customer", 1),
    ("Sofia Lindqvist", "IT Manager", "qualified", 1),
    ("Daniel Okafor", "Clinic Administrator", "lead", 1),
    ("Hannah Cole", "Head of Merchandising", "customer", 2),
    ("Liam Fischer", "Store Operations", "qualified", 2),
    ("Aisha Khan", "Finance Manager", "lead", 2),
    ("Noah Bergstrom", "CTO", "customer", 3),
    ("Grace Mwangi", "Product Manager", "qualified", 3),
    ("Oliver Grant", "Engineering Lead", "lead", 3),
    ("Camila Torres", "Plant Manager", "customer", 4),
    ("Ethan Walsh", "Supply Chain Analyst", "qualified", 4),
    ("Mei Tanaka", "Quality Director", "lead", 4),
    ("Victor Almeida", "Managing Director", "customer", 5),
    ("Rachel Stein", "Head of Operations", "qualified", 5),
    ("Jonas Weber", "Analyst", "lead", 5),
    ("Fatima Nasser", "Dean of Administration", "customer", 6),
    ("Peter Quinn", "IT Director", "qualified", 6),
    ("Lucy Armstrong", "Facilities Manager", "lead", 6),
    ("Andre Dubois", "Plant Director", "customer", 7),
    ("Ingrid Larsen", "Sustainability Lead", "qualified", 7),
    ("Samuel Adeyemi", "Procurement Manager", "lead", 7),
    ("Zoe Carter", "Category Manager", "customer", 8),
    ("Mateo Silva", "Logistics Coordinator", "qualified", 8),
    ("Nora Petrov", "Data Science Lead", "customer", 9),
    ("Felix Brandt", "Head of Sales", "qualified", 9),
    ("Olivia Marsh", "Claims Director", "customer", 10),
    ("Hugo Laurent", "Operations Analyst", "lead", 10),
]

PRODUCTS = [
    "Annual subscription",
    "Platform rollout",
    "Support plan",
    "Pilot program",
    "Expansion",
    "Renewal",
    "Training package",
    "Integration project",
    "Analytics add-on",
    "Site license",
]

NOTES = [
    "Reviewed requirements and shared a first outline.",
    "Met the team on site, good fit so far.",
    "Waiting on budget approval from their finance team.",
    "Sent the revised terms for review.",
    "Discussed timeline and onboarding plan.",
    "Introduced us to their operations lead.",
    "Concerns about pricing, offered a phased start.",
    "Confirmed the decision process and next steps.",
]
CALLS = [
    "Intro call, 30 minutes.",
    "Walked through the demo and answered questions.",
    "Checked in on the proposal.",
    "Discussed contract terms by phone.",
    "Quick call to confirm the schedule.",
]
EMAILS = [
    "Sent the proposal and pricing sheet.",
    "Followed up on the open questions.",
    "Shared case studies as requested.",
    "Sent meeting notes and action items.",
    "Replied to their security questionnaire.",
]
TEXTS = {"note": NOTES, "call": CALLS, "email": EMAILS}

# stage -> how many deals
STAGE_COUNTS = {
    "New": 5,
    "Qualified": 5,
    "Proposal": 5,
    "Negotiation": 5,
    "Won": 7,
    "Lost": 5,
}


def build(today: date) -> dict[str, list[dict]]:
    rnd = random.Random(42)
    orgs = [
        {
            "id": i + 1,
            "name": n,
            "website": f"https://{w}",
            "industry": ind,
            "notes": f"{n} has been a {ind.lower()} account since the start of the year.",
        }
        for i, (n, w, ind) in enumerate(ORGS)
    ]
    contacts = []
    for i, (n, t, s, o) in enumerate(CONTACTS):
        first, last = n.replace("Dr. ", "").split()[:2]
        contacts.append(
            {
                "id": i + 1,
                "name": n,
                "job_title": t,
                "status": s,
                "organization_id": o + 1,
                "email": f"{first}.{last}@{ORGS[o][1]}".lower(),
                "phone": f"+1 555 01{rnd.randint(10, 99)}",
            }
        )
    by_org = {
        o["id"]: [c for c in contacts if c["organization_id"] == o["id"]] for o in orgs
    }

    deals, activities = [], []

    def log(**kw):
        base = {
            "id": len(activities) + 1,
            "contact_id": None,
            "deal_id": None,
            "follow_up_date": None,
            "done": False,
        }
        activities.append(base | kw)

    for stage, count in STAGE_COUNTS.items():
        for pos in range(count):
            org = rnd.choice(orgs)
            if stage == "Won":
                close = today - timedelta(days=rnd.randint(4, 170))
            elif stage == "Lost":
                close = today - timedelta(days=rnd.randint(10, 150))
            elif pos == 0 and stage != "New":
                close = today - timedelta(days=rnd.randint(3, 25))  # running late
            elif pos == 1 and stage == "New":
                close = today - timedelta(days=rnd.randint(3, 25))
            else:
                close = today + timedelta(days=rnd.randint(7, 120))
            deal = {
                "id": len(deals) + 1,
                "name": f"{str(org['name']).split()[0]} {rnd.choice(PRODUCTS)}",
                "organization_id": org["id"],
                "contact_id": rnd.choice(by_org[org["id"]])["id"],
                "stage": stage,
                "value": rnd.randint(4, 90) * 1000,
                "probability": rules.PROBABILITY[stage],
                "close_date": close,
                "position": pos,
            }
            deals.append(deal)
    deals[2]["contact_id"] = None  # one deal that needs a contact
    deals[12]["probability"] = 60  # one hand-set probability

    # stage-change entries: the path each later-stage deal took
    for d in deals:
        if d["stage"] in ("New", "Qualified", "Proposal"):
            continue
        path = (
            ["Proposal", "Lost"]
            if d["stage"] == "Lost"
            else rules.STAGES[: rules.STAGES.index(d["stage"]) + 1][-3:]
        )
        last = (
            d["close_date"]
            if d["stage"] in ("Won", "Lost")
            else today - timedelta(days=rnd.randint(2, 20))
        )
        for i in range(len(path) - 1, 0, -1):
            when = last - timedelta(days=(len(path) - 1 - i) * rnd.randint(6, 14))
            log(
                type="stage_change",
                deal_id=d["id"],
                occurred_at=when,
                description=rules.stage_change_text(path[i - 1], path[i]),
            )

    # notes, calls and emails
    for i in range(32):
        kind = rnd.choice(["note", "call", "email"])
        row = {
            "type": kind,
            "description": rnd.choice(TEXTS[kind]),
            "occurred_at": today - timedelta(days=rnd.randint(0, 60)),
        }
        if i % 3 == 0:
            log(contact_id=rnd.choice(contacts)["id"], **row)
        else:
            log(deal_id=rnd.choice(deals)["id"], **row)
    plain = [a for a in activities if a["type"] != "stage_change"]
    rnd.shuffle(plain)
    for a, delta, done in (
        [(a, rnd.randint(1, 10), False) for a in plain[:9]]  # upcoming
        + [(a, -rnd.randint(1, 12), False) for a in plain[9:14]]  # overdue
        + [(a, -rnd.randint(1, 20), True) for a in plain[14:20]]  # finished
    ):
        a["follow_up_date"], a["done"] = today + timedelta(days=delta), done
    return {
        "organizations": orgs,
        "contacts": contacts,
        "deals": deals,
        "activities": activities,
    }


def write_sample(conn: Connection, today: date | None = None) -> None:
    """Replace everything in the database with the sample data."""
    data = build(today or rules.today())
    for table in reversed(db.metadata.sorted_tables):
        conn.execute(table.delete())
    for name in ("organizations", "contacts", "deals", "activities"):
        conn.execute(insert(db.metadata.tables[name]), data[name])
    if conn.dialect.name == "postgresql":
        _move_sequences_on(conn)


def _move_sequences_on(conn: Connection) -> None:
    """The sample rows have their own ids, so the next new id has to come after them."""
    for name in ("organizations", "contacts", "deals", "activities"):
        table = db.metadata.tables[name]
        sequence = func.pg_get_serial_sequence(name, "id")
        conn.execute(select(func.setval(sequence, func.max(table.c.id))))


def seed(engine: Engine, today: date | None = None) -> None:
    with engine.begin() as conn:
        write_sample(conn, today)


def main() -> None:
    load_dotenv()
    if "ACCOUNTABLE_DB" not in os.environ and os.environ.get("DATABASE_URL"):
        raise SystemExit(
            "Refusing to reset the database in DATABASE_URL. Seed only resets SQLite."
        )
    engine, _ = db.init_db()
    seed(engine)
    print(f"Sample data written to {db.db_path()}")


if __name__ == "__main__":
    main()
