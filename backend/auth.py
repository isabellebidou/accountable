import os
from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient

ALGORITHMS = ["ES256", "RS256"]
bearer = HTTPBearer(auto_error=False)


def supabase_url() -> str:
    return os.environ.get("SUPABASE_URL", "").rstrip("/")


def check_settings(dialect_name: str) -> None:
    """Refuse to start with settings that would let sign-in be faked or skipped."""
    if not supabase_url():
        raise RuntimeError("SUPABASE_URL is not set")
    if dialect_name == "postgresql" and not supabase_url().startswith("https://"):
        raise RuntimeError("SUPABASE_URL must be https when using Postgres")


@lru_cache
def _key_client(url: str) -> PyJWKClient:
    return PyJWKClient(f"{url}/auth/v1/.well-known/jwks.json")


def _unauthorized(reason: str) -> HTTPException:
    return HTTPException(
        401, f"Not signed in: {reason}", headers={"WWW-Authenticate": "Bearer"}
    )


def email_from_token(token: str) -> str:
    url = supabase_url()
    try:
        key = _key_client(url).get_signing_key_from_jwt(token).key
        claims = jwt.decode(
            token,
            key,
            algorithms=ALGORITHMS,
            audience="authenticated",
            issuer=f"{url}/auth/v1",
            options={"require": ["exp", "iss", "aud"]},
        )
    except jwt.PyJWTError as error:
        raise _unauthorized("invalid token") from error
    email = claims.get("email")
    if not isinstance(email, str) or not email:
        raise _unauthorized("the token has no email")
    return email


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    if credentials is None:
        raise _unauthorized("no token")
    return email_from_token(credentials.credentials)


User = Annotated[str, Depends(current_user)]
