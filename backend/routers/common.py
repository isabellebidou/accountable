from fastapi import HTTPException
from sqlalchemy import select


def get_or_404(conn, table, record_id: int) -> dict:
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
    if row is None:
        raise HTTPException(
            404, f"{table.name[:-1].capitalize()} {record_id} not found"
        )
    return dict(row)


def require_exists(conn, table, record_id: int | None, label: str) -> None:
    """Raise a 422 when a record points at a parent that does not exist."""
    if (
        record_id is not None
        and conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None
    ):
        raise HTTPException(422, f"{label} {record_id} does not exist")
