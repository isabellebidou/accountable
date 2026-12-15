"""The four tables as they were before sign-in."""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None

STAGES = "'New','Qualified','Proposal','Negotiation','Won','Lost'"
ONE_PARENT = sa.or_(
    sa.and_(sa.column("contact_id").is_not(None), sa.column("deal_id").is_(None)),
    sa.and_(sa.column("contact_id").is_(None), sa.column("deal_id").is_not(None)),
)


def upgrade() -> None:
    op.create_table(
        "organizations",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("website", sa.String),
        sa.Column("industry", sa.String),
        sa.Column("notes", sa.Text),
    )
    op.create_table(
        "contacts",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("email", sa.String),
        sa.Column("phone", sa.String),
        sa.Column("job_title", sa.String),
        sa.Column("status", sa.String, nullable=False),
        sa.Column(
            "organization_id",
            sa.Integer,
            sa.ForeignKey("organizations.id", ondelete="SET NULL"),
        ),
        sa.CheckConstraint(
            "status IN ('lead','qualified','customer')", name="ck_contact_status"
        ),
    )
    op.create_table(
        "deals",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column(
            "organization_id",
            sa.Integer,
            sa.ForeignKey("organizations.id", ondelete="SET NULL"),
        ),
        sa.Column(
            "contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="SET NULL")
        ),
        sa.Column("stage", sa.String, nullable=False),
        sa.Column("value", sa.BigInteger, nullable=False),
        sa.Column("probability", sa.Integer, nullable=False),
        sa.Column("close_date", sa.Date),
        sa.Column("position", sa.Integer, nullable=False),
        sa.CheckConstraint(f"stage IN ({STAGES})", name="ck_deal_stage"),
        sa.CheckConstraint("value >= 0", name="ck_deal_value"),
        sa.CheckConstraint("probability BETWEEN 0 AND 100", name="ck_deal_probability"),
    )
    op.create_table(
        "activities",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("type", sa.String, nullable=False),
        sa.Column(
            "contact_id", sa.Integer, sa.ForeignKey("contacts.id", ondelete="CASCADE")
        ),
        sa.Column("deal_id", sa.Integer, sa.ForeignKey("deals.id", ondelete="CASCADE")),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("occurred_at", sa.Date, nullable=False),
        sa.Column("follow_up_date", sa.Date),
        sa.Column("done", sa.Boolean, nullable=False),
        sa.CheckConstraint(
            "type IN ('note','call','email','stage_change')", name="ck_activity_type"
        ),
        sa.CheckConstraint(ONE_PARENT, name="ck_activity_one_parent"),
    )
