import os
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
)

DEFAULT_DB = Path(__file__).resolve().parent.parent / "data" / "accountable.db"
STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ACTIVITY_TYPES = ["note", "call", "email", "stage_change"]
CONTACT_STATUSES = ["lead", "qualified", "customer"]

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL")),
    CheckConstraint(
        "status IN ('lead','qualified','customer')", name="ck_contact_status"
    ),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL")),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False, default=0),
    CheckConstraint(
        "stage IN ('New','Qualified','Proposal','Negotiation','Won','Lost')",
        name="ck_deal_stage",
    ),
    CheckConstraint("value >= 0", name="ck_deal_value"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="ck_deal_probability"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE")),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE")),
    Column("description", Text, nullable=False),
    Column("occurred_at", Date, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    CheckConstraint(
        "type IN ('note','call','email','stage_change')", name="ck_activity_type"
    ),
    CheckConstraint(
        "(contact_id IS NOT NULL) + (deal_id IS NOT NULL) = 1",
        name="ck_activity_one_parent",
    ),
)

_engine: Engine | None = None


def db_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB", DEFAULT_DB))


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}")

    @event.listens_for(engine, "connect")
    def _foreign_keys_on(conn, _record):
        conn.execute("PRAGMA foreign_keys=ON")

    return engine


def init_db() -> tuple[Engine, bool]:
    """Open the configured database, create tables, and say whether the file was new."""
    global _engine
    path = db_path()
    is_new = not path.exists()
    if _engine is not None:
        _engine.dispose()
    _engine = make_engine(path)
    metadata.create_all(_engine)
    return _engine, is_new


def get_engine() -> Engine:
    if _engine is None:
        return init_db()[0]
    return _engine
