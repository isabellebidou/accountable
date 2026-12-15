import os
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Connection,
    Date,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    and_,
    column,
    create_engine,
    event,
    inspect,
    or_,
)

DEFAULT_DB = Path(__file__).resolve().parent.parent / "data" / "accountable.db"
STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ACTIVITY_TYPES = ["note", "call", "email", "stage_change"]
CONTACT_STATUSES = ["lead", "qualified", "customer"]

SAMPLE_DATA = "Sample data"

metadata = MetaData()


def who_columns() -> list[Column]:
    """Who added a record and who last changed it. Old rows count as sample data."""
    return [
        Column("created_by", String, nullable=False, server_default=SAMPLE_DATA),
        Column("updated_by", String, nullable=False, server_default=SAMPLE_DATA),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *who_columns(),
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
    *who_columns(),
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
    Column("value", BigInteger, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False, default=0),
    *who_columns(),
    CheckConstraint(
        "stage IN ('New','Qualified','Proposal','Negotiation','Won','Lost')",
        name="ck_deal_stage",
    ),
    CheckConstraint("value >= 0", name="ck_deal_value"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="ck_deal_probability"),
)

ONE_PARENT = or_(
    and_(column("contact_id").is_not(None), column("deal_id").is_(None)),
    and_(column("contact_id").is_(None), column("deal_id").is_not(None)),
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
    *who_columns(),
    CheckConstraint(
        "type IN ('note','call','email','stage_change')", name="ck_activity_type"
    ),
    CheckConstraint(ONE_PARENT, name="ck_activity_one_parent"),
)

_engine: Engine | None = None
MIGRATIONS = Path(__file__).resolve().parent / "migrations"


def db_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB", DEFAULT_DB))


def database_url() -> str:
    """ACCOUNTABLE_DB (a SQLite file) wins, then DATABASE_URL, then the default file."""
    if "ACCOUNTABLE_DB" not in os.environ and os.environ.get("DATABASE_URL"):
        url = os.environ["DATABASE_URL"]
        for old in ("postgres://", "postgresql://"):
            if url.startswith(old):
                return "postgresql+psycopg://" + url[len(old) :]
        return url
    return f"sqlite:///{db_path()}"


def make_engine(url: str) -> Engine:
    if not url.startswith("sqlite"):
        return create_engine(url, pool_pre_ping=True)
    db_path().parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(url)

    @event.listens_for(engine, "connect")
    def _foreign_keys_on(conn, _record):
        conn.execute("PRAGMA foreign_keys=ON")

    return engine


def migrate(conn: Connection) -> bool:
    """Bring the database up to date and say whether this run created the tables."""
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS))
    config.attributes["connection"] = conn
    tables = set(inspect(conn).get_table_names())
    if "alembic_version" not in tables and "organizations" in tables:
        command.stamp(config, "0001")  # a database from before migrations
    created = "organizations" not in tables
    command.upgrade(config, "head")
    return created


def init_db(seed_new: bool = True) -> tuple[Engine, bool]:
    """Open the configured database, migrate it, seed it if new, and say whether it was new."""
    from . import seed

    global _engine
    if _engine is not None:
        _engine.dispose()
    _engine = make_engine(database_url())
    with _engine.begin() as conn:
        is_new = migrate(conn)
        if is_new and seed_new:
            seed.write_sample(conn)
    return _engine, is_new


def get_engine() -> Engine:
    if _engine is None:
        return init_db()[0]
    return _engine
