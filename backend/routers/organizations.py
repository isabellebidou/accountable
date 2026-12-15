from fastapi import APIRouter
from sqlalchemy import delete, func, insert, select, update

from .. import db, rules
from ..auth import User
from ..schemas import OrganizationIn
from .common import get_or_404

router = APIRouter(prefix="/api/organizations", tags=["organizations"])
o, c, d = db.organizations, db.contacts, db.deals


def _with_counts(conn, rows: list[dict]) -> list[dict]:
    contacts = dict(
        conn.execute(
            select(c.c.organization_id, func.count()).group_by(c.c.organization_id)
        ).all()
    )
    open_deals = dict(
        conn.execute(
            select(d.c.organization_id, func.count())
            .where(d.c.stage.in_(rules.OPEN_STAGES))
            .group_by(d.c.organization_id)
        ).all()
    )
    return [
        r
        | {
            "contact_count": contacts.get(r["id"], 0),
            "open_deal_count": open_deals.get(r["id"], 0),
        }
        for r in rows
    ]


@router.get("")
def list_organizations():
    with db.get_engine().connect() as conn:
        rows = [dict(r) for r in conn.execute(select(o).order_by(o.c.name)).mappings()]
        return _with_counts(conn, rows)


@router.post("", status_code=201)
def create_organization(body: OrganizationIn, user: User):
    with db.get_engine().begin() as conn:
        new_id = conn.execute(
            insert(o)
            .values(**body.model_dump(), created_by=user, updated_by=user)
            .returning(o.c.id)
        ).scalar_one()
        return _with_counts(conn, [get_or_404(conn, o, new_id)])[0]


@router.get("/{org_id}")
def read_organization(org_id: int):
    with db.get_engine().connect() as conn:
        return _with_counts(conn, [get_or_404(conn, o, org_id)])[0]


@router.put("/{org_id}")
def update_organization(org_id: int, body: OrganizationIn, user: User):
    with db.get_engine().begin() as conn:
        get_or_404(conn, o, org_id)
        conn.execute(
            update(o)
            .where(o.c.id == org_id)
            .values(**body.model_dump(), updated_by=user)
        )
        return _with_counts(conn, [get_or_404(conn, o, org_id)])[0]


@router.get("/{org_id}/impact")
def organization_impact(org_id: int):
    with db.get_engine().connect() as conn:
        row = get_or_404(conn, o, org_id)
        return {
            "name": row["name"],
            "contacts": conn.scalar(
                select(func.count()).select_from(c).where(c.c.organization_id == org_id)
            ),
            "deals": conn.scalar(
                select(func.count()).select_from(d).where(d.c.organization_id == org_id)
            ),
        }


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int):
    with db.get_engine().begin() as conn:
        get_or_404(conn, o, org_id)
        conn.execute(
            update(c).where(c.c.organization_id == org_id).values(organization_id=None)
        )
        conn.execute(
            update(d).where(d.c.organization_id == org_id).values(organization_id=None)
        )
        conn.execute(delete(o).where(o.c.id == org_id))
