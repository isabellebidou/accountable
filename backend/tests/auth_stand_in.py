"""A small app that answers like Supabase Auth, for tests and `npm run dev:test`.

It makes a new signing key at each start. It is never imported by the real app.
"""

import os
import time

import jwt
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from jwt.algorithms import ECAlgorithm

EMAIL = "test.user@example.com"
PASSWORD = "accountable-test"
LIFETIME = 3600

KEY = ec.generate_private_key(ec.SECP256R1())
JWK = {
    **ECAlgorithm.to_jwk(KEY.public_key(), as_dict=True),
    "kid": "stand-in",
    "alg": "ES256",
    "use": "sig",
}

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)


def base_url() -> str:
    return os.environ.get("SUPABASE_URL", "http://127.0.0.1:8767").rstrip("/")


def make_token(email: str = EMAIL, lifetime: int = LIFETIME) -> str:
    now = int(time.time())
    claims = {
        "iss": f"{base_url()}/auth/v1",
        "aud": "authenticated",
        "sub": "00000000-0000-0000-0000-000000000001",
        "email": email,
        "role": "authenticated",
        "iat": now,
        "exp": now + lifetime,
    }
    return jwt.encode(claims, KEY, algorithm="ES256", headers={"kid": JWK["kid"]})


def user_body(email: str = EMAIL) -> dict:
    return {
        "id": "00000000-0000-0000-0000-000000000001",
        "aud": "authenticated",
        "role": "authenticated",
        "email": email,
        "app_metadata": {},
        "user_metadata": {},
        "created_at": "2026-01-01T00:00:00Z",
    }


def session_body() -> dict:
    return {
        "access_token": make_token(),
        "token_type": "bearer",
        "expires_in": LIFETIME,
        "expires_at": int(time.time()) + LIFETIME,
        "refresh_token": "stand-in-refresh",
        "user": user_body(),
    }


@app.post("/auth/v1/token")
def token(grant_type: str, body: dict):
    if (
        grant_type == "refresh_token"
        and body.get("refresh_token") == "stand-in-refresh"
    ):
        return session_body()
    if grant_type == "password" and (body.get("email"), body.get("password")) == (
        EMAIL,
        PASSWORD,
    ):
        return session_body()
    return JSONResponse(
        {
            "code": 400,
            "error_code": "invalid_credentials",
            "msg": "Invalid login credentials",
        },
        status_code=400,
    )


@app.get("/auth/v1/user")
def user(authorization: str = Header("")):
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "no token")
    return user_body()


@app.post("/auth/v1/logout", status_code=204)
def logout():
    return None


@app.get("/auth/v1/.well-known/jwks.json")
def jwks():
    return {"keys": [JWK]}
