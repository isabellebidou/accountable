from fastapi import APIRouter
from sqlalchemy import delete, func, insert, or_, select, update

from .. import db
from ..auth import User
from ..schemas import ContactIn
from .activities import out as activity_out
from .activities import timeline_select
from .common import get_or_404, require_exists

router = APIRouter(prefix="/api/contacts", tags=["contacts"])
c, o, d, a = db.contacts, db.organizations, db.deals, db.activities


def _select():
    return select(c, o.c.name.label("organization_name")).select_from(
        c.outerjoin(o, c.c.organization_id == o.c.id)
    )


def _one(conn, contact_id: int) -> dict:
    get_or_404(conn, c, contact_id)
    return dict(conn.execute(_select().where(c.c.id == contact_id)).mappings().one())


@router.get("")
def list_contacts():
    with db.get_engine().connect() as conn:
        return [dict(r) for r in conn.execute(_select().order_by(c.c.name)).mappings()]


@router.post("", status_code=201)
def create_contact(body: ContactIn, user: User):
    with db.get_engine().begin() as conn:
        require_exists(conn, o, body.organization_id, "Organization")
        new_id = conn.execute(
            insert(c)
            .values(**body.model_dump(), created_by=user, updated_by=user)
            .returning(c.c.id)
        ).scalar_one()
        return _one(conn, new_id)


@router.get("/{contact_id}")
def read_contact(contact_id: int):
    with db.get_engine().connect() as conn:
        return _one(conn, contact_id)


@router.put("/{contact_id}")
def update_contact(contact_id: int, body: ContactIn, user: User):
    with db.get_engine().begin() as conn:
        old = get_or_404(conn, c, contact_id)
        require_exists(conn, o, body.organization_id, "Organization")
        if body.organization_id != old["organization_id"]:
            # a main contact has to belong to the deal's organization, so those deals now need one
            conn.execute(
                update(d)
                .where(
                    d.c.contact_id == contact_id,
                    d.c.organization_id.is_distinct_from(body.organization_id),
                )
                .values(contact_id=None)
            )
        conn.execute(
            update(c)
            .where(c.c.id == contact_id)
            .values(**body.model_dump(), updated_by=user)
        )
        return _one(conn, contact_id)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int):
    """The contact's own activities plus those on deals where they are the main contact."""
    with db.get_engine().connect() as conn:
        get_or_404(conn, c, contact_id)
        on_their_deals = select(d.c.id).where(d.c.contact_id == contact_id)
        rows = conn.execute(
            timeline_select()
            .where(or_(a.c.contact_id == contact_id, a.c.deal_id.in_(on_their_deals)))
            .order_by(a.c.occurred_at.desc(), a.c.id.desc())
        ).mappings()
        return [activity_out(r) for r in rows]


@router.get("/{contact_id}/impact")
def contact_impact(contact_id: int):
    with db.get_engine().connect() as conn:
        row = get_or_404(conn, c, contact_id)
        return {
            "name": row["name"],
            "activities": conn.scalar(
                select(func.count()).select_from(a).where(a.c.contact_id == contact_id)
            ),
            "deals": conn.scalar(
                select(func.count()).select_from(d).where(d.c.contact_id == contact_id)
            ),
        }


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int):
    with db.get_engine().begin() as conn:
        get_or_404(conn, c, contact_id)
        conn.execute(delete(a).where(a.c.contact_id == contact_id))
        conn.execute(
            update(d).where(d.c.contact_id == contact_id).values(contact_id=None)
        )
        conn.execute(delete(c).where(c.c.id == contact_id))
