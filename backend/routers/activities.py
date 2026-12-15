from fastapi import APIRouter, HTTPException
from sqlalchemy import delete, insert, select, update

from .. import db, rules
from ..auth import User
from ..schemas import ActivityIn, DoneIn
from .common import get_or_404, require_exists

router = APIRouter(prefix="/api/activities", tags=["activities"])
a, c, d = db.activities, db.contacts, db.deals


def timeline_select():
    """Activities with the name of the deal they belong to, for labelling in timelines."""
    return select(a, d.c.name.label("deal_name")).select_from(
        a.outerjoin(d, a.c.deal_id == d.c.id)
    )


def out(row) -> dict:
    row = dict(row)
    return row | {
        "overdue": rules.is_overdue(row["follow_up_date"], row["done"], rules.today())
    }


def _one(conn, activity_id: int) -> dict:
    get_or_404(conn, a, activity_id)
    return out(
        conn.execute(timeline_select().where(a.c.id == activity_id)).mappings().one()
    )


def _check(conn, body: ActivityIn) -> None:
    if (body.contact_id is None) == (body.deal_id is None):
        raise HTTPException(
            422, "An activity belongs to exactly one contact or one deal"
        )
    require_exists(conn, c, body.contact_id, "Contact")
    require_exists(conn, d, body.deal_id, "Deal")


def _editable(conn, activity_id: int) -> dict:
    row = get_or_404(conn, a, activity_id)
    if row["type"] == "stage_change":
        raise HTTPException(
            422, "Stage changes are logged by the system and cannot be changed"
        )
    return row


@router.get("")
def list_activities():
    with db.get_engine().connect() as conn:
        rows = conn.execute(
            timeline_select().order_by(a.c.occurred_at.desc(), a.c.id.desc())
        ).mappings()
        return [out(r) for r in rows]


@router.post("", status_code=201)
def create_activity(body: ActivityIn, user: User):
    with db.get_engine().begin() as conn:
        _check(conn, body)
        values = body.model_dump()
        if values["follow_up_date"] is None:
            values["done"] = False
        values |= {"created_by": user, "updated_by": user}
        new_id = conn.execute(insert(a).values(**values).returning(a.c.id)).scalar_one()
        return _one(conn, new_id)


@router.get("/{activity_id}")
def read_activity(activity_id: int):
    with db.get_engine().connect() as conn:
        return _one(conn, activity_id)


@router.put("/{activity_id}")
def update_activity(activity_id: int, body: ActivityIn, user: User):
    with db.get_engine().begin() as conn:
        _editable(conn, activity_id)
        _check(conn, body)
        values = body.model_dump()
        if values["follow_up_date"] is None:
            values["done"] = False
        values["updated_by"] = user
        conn.execute(update(a).where(a.c.id == activity_id).values(**values))
        return _one(conn, activity_id)


@router.patch("/{activity_id}/done")
def mark_done(activity_id: int, body: DoneIn, user: User):
    with db.get_engine().begin() as conn:
        row = _editable(conn, activity_id)
        if row["follow_up_date"] is None:
            raise HTTPException(
                422, "Only an activity with a follow-up date can be marked done"
            )
        conn.execute(
            update(a)
            .where(a.c.id == activity_id)
            .values(done=body.done, updated_by=user)
        )
        return _one(conn, activity_id)


@router.get("/{activity_id}/impact")
def activity_impact(activity_id: int):
    with db.get_engine().connect() as conn:
        row = _editable(conn, activity_id)
        return {"name": row["description"]}


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int):
    with db.get_engine().begin() as conn:
        _editable(conn, activity_id)
        conn.execute(delete(a).where(a.c.id == activity_id))
