import re
import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from backend import auth
from backend.main import app
from backend.tests import auth_stand_in
from backend.tests.conftest import SUPABASE_URL, signed_in


def token(**changes) -> str:
    now = int(time.time())
    claims = {
        "iss": f"{SUPABASE_URL}/auth/v1",
        "aud": "authenticated",
        "email": "a@example.com",
        "iat": now,
        "exp": now + 600,
    } | changes
    claims = {k: v for k, v in claims.items() if v is not None}
    return jwt.encode(
        claims, auth_stand_in.KEY, algorithm="ES256", headers={"kid": "stand-in"}
    )


def bearer(value: str) -> dict:
    return {"Authorization": f"Bearer {value}"}


def routes() -> list[tuple[str, str]]:
    """Every address and method the app answers, with a 1 for each id."""
    paths = app.openapi()["paths"]
    return [
        (re.sub(r"\{\w+\}", "1", path), method.upper())
        for path, methods in paths.items()
        for method in methods
    ]


@pytest.fixture
def anonymous(test_db):
    with TestClient(app, base_url="http://127.0.0.1") as c:
        yield c


def test_every_api_route_refuses_without_a_token(anonymous):
    found = routes()
    assert len(found) > 20
    for path, method in found:
        r = anonymous.request(method, path)
        assert r.status_code == 401, (method, path)
        assert "detail" in r.json()


@pytest.mark.parametrize(
    "headers",
    [
        bearer("not-a-token"),
        bearer(
            jwt.encode(
                {"aud": "authenticated"},
                ec.generate_private_key(ec.SECP256R1()),
                algorithm="ES256",
                headers={"kid": "stand-in"},
            )
        ),
        bearer(token(exp=int(time.time()) - 10)),
        bearer(token(iss="https://other.example/auth/v1")),
        bearer(token(aud="anon")),
        bearer(token(email=None)),
        bearer(token(exp=None)),
        {"Authorization": "Basic abc"},
    ],
    ids=[
        "garbage",
        "bad-signature",
        "expired",
        "wrong-issuer",
        "wrong-audience",
        "no-email",
        "no-expiry",
        "not-bearer",
    ],
)
def test_bad_tokens_are_refused(anonymous, headers):
    assert anonymous.get("/api/organizations", headers=headers).status_code == 401


def test_a_good_token_is_accepted(anonymous):
    r = anonymous.get("/api/organizations", headers=bearer(token()))
    assert r.status_code == 200


def test_token_signed_with_a_symmetric_key_is_refused(anonymous):
    hs = jwt.encode(
        {"aud": "authenticated", "email": "a@example.com", "exp": time.time() + 99},
        "x" * 40,
        algorithm="HS256",
        headers={"kid": "stand-in"},
    )
    assert anonymous.get("/api/organizations", headers=bearer(hs)).status_code == 401


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_docs_routes_are_gone(client, path):
    assert client.get(path).status_code == 404


def test_plain_http_supabase_is_refused_with_postgres(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "http://127.0.0.1:8767")
    auth.check_settings("sqlite")
    with pytest.raises(RuntimeError, match="https"):
        auth.check_settings("postgresql")


def test_missing_supabase_url_is_refused(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL")
    with pytest.raises(RuntimeError, match="SUPABASE_URL"):
        auth.check_settings("sqlite")


def test_user_comes_from_the_token(client):
    r = client.post(
        "/api/organizations", json={"name": "X"}, headers=signed_in("who@example.com")
    )
    assert r.json()["created_by"] == "who@example.com"
