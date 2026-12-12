from contextlib import asynccontextmanager

from fastapi import FastAPI

from . import db, rules, seed
from .routers import activities, contacts, dashboard, deals, organizations


@asynccontextmanager
async def lifespan(_app: FastAPI):
    engine, is_new = db.init_db()
    if is_new:
        seed.seed(engine)
    yield
    engine.dispose()


app = FastAPI(title="Accountable", lifespan=lifespan)


@app.get("/api/health")
def health():
    return {"status": "ok", "today": rules.today().isoformat()}


app.include_router(organizations.router)
app.include_router(contacts.router)
app.include_router(deals.router)
app.include_router(activities.router)
app.include_router(dashboard.router)
