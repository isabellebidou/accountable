from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware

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
# there is no sign-in, so refuse other host names (this stops DNS rebinding from a web page)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])


@app.get("/api/health")
def health():
    return {"status": "ok", "today": rules.today().isoformat()}


app.include_router(organizations.router)
app.include_router(contacts.router)
app.include_router(deals.router)
app.include_router(activities.router)
app.include_router(dashboard.router)
