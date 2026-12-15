"""Record who added and who last changed each row."""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"

TABLES = ["organizations", "contacts", "deals", "activities"]


def upgrade() -> None:
    for table in TABLES:
        for name in ("created_by", "updated_by"):
            op.add_column(
                table,
                sa.Column(
                    name, sa.String, nullable=False, server_default="Sample data"
                ),
            )
