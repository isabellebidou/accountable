"""Turn on row level security, so Supabase's Data API cannot reach the tables.

There are no policies on purpose: the backend connects as the tables' owner, which is not
subject to them, and the publishable key gets nothing. SQLite has no such thing.
"""

from alembic import op

revision = "0003"
down_revision = "0002"

TABLES = ["alembic_version", "organizations", "contacts", "deals", "activities"]


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for table in TABLES:
        op.execute(f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY')
