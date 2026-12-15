from fastapi import APIRouter, HTTPException
from sqlalchemy import delete, func, insert, select, update

from .. import db, rules
from ..auth import User
from ..schemas import DealIn, MoveIn
from .activities import out as activity_out
from .activities import timeline_select
from .common import get_or_404, require_exists

router = APIRouter(prefix="/api/deals", tags=["deals"])
d, c, o, a = db.deals, db.contacts, db.organizations, db.activities


def _select():
    return select(
        d, o.c.name.label("organization_name"), c.c.name.label("contact_name")
    ).select_from(
        d.outerjoin(o, d.c.organization_id == o.c.id).outerjoin(
            c, d.c.contact_id == c.c.id
        )
    )


def _out(row: dict, today) -> dict:
    return dict(row) | {
        "late": rules.is_late(row["stage"], row["close_date"], today),
        "needs_contact": rules.needs_contact(row["contact_id"]),
    }


def _one(conn, deal_id: int) -> dict:
    get_or_404(conn, d, deal_id)
    return _out(
        conn.execute(_select().where(d.c.id == deal_id)).mappings().one(), rules.today()
    )


def _column_ids(conn, stage: str, skip: int | None = None) -> list[int]:
    rows = conn.execute(
        select(d.c.id).where(d.c.stage == stage).order_by(d.c.position, d.c.id)
    ).scalars()
    return [i for i in rows if i != skip]


def _renumber(conn, ids: list[int]) -> None:
    for pos, deal_id in enumerate(ids):
        conn.execute(update(d).where(d.c.id == deal_id).values(position=pos))


def _check_links(conn, organization_id: int, contact_id: int | None) -> None:
    require_exists(conn, o, organization_id, "Organization")
    require_exists(conn, c, contact_id, "Contact")
    if contact_id is None:
        return
    query = select(c.c.organization_id).where(c.c.id == contact_id)
    if conn.scalar(query) != organization_id:
        raise HTTPException(
            422, "The main contact must belong to the deal's organization"
        )


def _log_stage_change(conn, deal_id: int, old: str, new: str, user: str) -> None:
    conn.execute(
        insert(a).values(
            type="stage_change",
            deal_id=deal_id,
            description=rules.stage_change_text(old, new),
            occurred_at=rules.today(),
            done=False,
            created_by=user,
            updated_by=user,
        )
    )


def _place(conn, deal: dict, stage: str, position: int | None, user: str) -> None:
    """Put a deal at a position in a column (the end when position is None), renumbering both columns."""
    target = _column_ids(conn, stage, skip=deal["id"])
    if position is None:
        position = len(target)
    if position > len(target):
        raise HTTPException(
            422, f"Position {position} is past the end of the {stage} column"
        )
    target.insert(position, deal["id"])
    changed = stage != deal["stage"]
    probability, close_date = rules.apply_stage(
        deal["stage"], stage, deal["probability"], deal["close_date"], rules.today()
    )
    if changed:
        conn.execute(
            update(d)
            .where(d.c.id == deal["id"])
            .values(
                stage=stage,
                probability=probability,
                close_date=close_date,
                updated_by=user,
            )
        )
        _renumber(conn, _column_ids(conn, deal["stage"], skip=deal["id"]))
        _log_stage_change(conn, deal["id"], deal["stage"], stage, user)
    _renumber(conn, target)


@router.get("")
def list_deals():
    today = rules.today()
    with db.get_engine().connect() as conn:
        rows = conn.execute(_select().order_by(d.c.name)).mappings()
        return [_out(r, today) for r in rows]


@router.post("", status_code=201)
def create_deal(body: DealIn, user: User):
    with db.get_engine().begin() as conn:
        _check_links(conn, body.organization_id, body.contact_id)
        probability, close_date = rules.apply_stage(
            None, body.stage, body.probability, body.close_date, rules.today()
        )
        position = len(_column_ids(conn, body.stage))
        values = body.model_dump() | {
            "probability": probability,
            "close_date": close_date,
            "position": position,
            "created_by": user,
            "updated_by": user,
        }
        new_id = conn.execute(insert(d).values(**values).returning(d.c.id)).scalar_one()
        return _one(conn, new_id)


@router.get("/{deal_id}")
def read_deal(deal_id: int):
    with db.get_engine().connect() as conn:
        return _one(conn, deal_id)


@router.put("/{deal_id}")
def update_deal(deal_id: int, body: DealIn, user: User):
    with db.get_engine().begin() as conn:
        old = get_or_404(conn, d, deal_id)
        contact_id = body.contact_id
        if (
            body.organization_id != old["organization_id"]
            and contact_id == old["contact_id"]
        ):
            contact_id = None  # the old contact belongs to the old organization
        _check_links(conn, body.organization_id, contact_id)
        stage_changed = body.stage != old["stage"]
        fields = {
            "name": body.name,
            "organization_id": body.organization_id,
            "contact_id": contact_id,
            "value": body.value,
            "close_date": body.close_date,
            "updated_by": user,
        }
        if (
            body.close_date is None
            and not stage_changed
            and not rules.is_open(body.stage)
        ):
            fields["close_date"] = old[
                "close_date"
            ]  # a closed deal keeps the date it closed
        if not stage_changed:
            fields["probability"] = (
                body.probability if body.probability is not None else old["probability"]
            )
        conn.execute(update(d).where(d.c.id == deal_id).values(**fields))
        if stage_changed:
            # same code as a drag: new probability, close date for Won and Lost, end of the new column, log entry
            _place(conn, get_or_404(conn, d, deal_id), body.stage, None, user)
            if body.probability is not None:  # typed together with the new stage
                conn.execute(
                    update(d)
                    .where(d.c.id == deal_id)
                    .values(probability=body.probability)
                )
        return _one(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: MoveIn, user: User):
    with db.get_engine().begin() as conn:
        deal = get_or_404(conn, d, deal_id)
        _place(conn, deal, body.stage, body.position, user)
        return _one(conn, deal_id)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int):
    with db.get_engine().connect() as conn:
        get_or_404(conn, d, deal_id)
        rows = conn.execute(
            timeline_select()
            .where(a.c.deal_id == deal_id)
            .order_by(a.c.occurred_at.desc(), a.c.id.desc())
        ).mappings()
        return [activity_out(r) for r in rows]


@router.get("/{deal_id}/impact")
def deal_impact(deal_id: int):
    with db.get_engine().connect() as conn:
        row = get_or_404(conn, d, deal_id)
        return {
            "name": row["name"],
            "activities": conn.scalar(
                select(func.count()).select_from(a).where(a.c.deal_id == deal_id)
            ),
        }


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int):
    with db.get_engine().begin() as conn:
        deal = get_or_404(conn, d, deal_id)
        conn.execute(delete(a).where(a.c.deal_id == deal_id))
        conn.execute(delete(d).where(d.c.id == deal_id))
        _renumber(conn, _column_ids(conn, deal["stage"]))
