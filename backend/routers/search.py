import unicodedata

from fastapi import APIRouter
from sqlalchemy import select

from .. import db

router = APIRouter(prefix="/api/search", tags=["search"])
LIMIT = 5


def _fold(text: str) -> str:
    """Lower case and drop accents, so "JOSE" finds "José"."""
    decomposed = unicodedata.normalize("NFKD", text).casefold()
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def _matches(conn, table, needle: str) -> list[dict]:
    """Names are compared here, not in SQL, so SQLite and Postgres agree and % and _ are plain characters."""
    rows = conn.execute(select(table.c.id, table.c.name)).mappings()
    found = [dict(r) for r in rows if needle in _fold(r["name"])]
    found.sort(key=lambda r: (_fold(r["name"]), r["id"]))
    return found[:LIMIT]


@router.get("")
def search(q: str = ""):
    needle = _fold(q.strip())
    if not needle:
        return {"organizations": [], "contacts": [], "deals": []}
    with db.get_engine().connect() as conn:
        return {
            "organizations": _matches(conn, db.organizations, needle),
            "contacts": _matches(conn, db.contacts, needle),
            "deals": _matches(conn, db.deals, needle),
        }
