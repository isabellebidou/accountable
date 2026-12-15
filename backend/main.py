import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from . import auth, db, rules
from .routers import (
    activities,
    contacts,
    dashboard,
    deals,
    organizations,
    search,
)

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"]
SIGNED_IN = [
    Depends(auth.current_user)
]  # on every /api route, but not on the built frontend


@asynccontextmanager
async def lifespan(_app: FastAPI):
    engine, _ = db.init_db()
    auth.check_settings(engine.dialect.name)
    yield
    engine.dispose()


def allowed_hosts() -> list[str]:
    """This computer, and the address Render gives the app when it runs there."""
    hosts = ["127.0.0.1", "localhost"]
    render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
    return hosts + [render_host] if render_host else hosts


def create_app(frontend: Path | None = DIST) -> FastAPI:
    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts())

    @app.get("/api/health", dependencies=SIGNED_IN)
    def health():
        return {"status": "ok", "today": rules.today().isoformat()}

    for module in (organizations, contacts, deals, activities, dashboard, search):
        app.include_router(module.router, dependencies=SIGNED_IN)

    @app.api_route(
        "/api/{rest:path}",
        methods=METHODS,
        dependencies=SIGNED_IN,
        include_in_schema=False,
    )
    def no_such_address(rest: str):
        raise HTTPException(404, "Not found")

    if frontend is not None and frontend.exists():
        app.frontend("/", directory=frontend, fallback="index.html")
    return app


app = create_app()
