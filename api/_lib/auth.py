"""Verify Neon Auth access tokens (EdDSA JWT) against the branch JWKS."""
import os
from functools import lru_cache
from urllib.parse import urlsplit
from uuid import UUID

import jwt
from fastapi import Header, HTTPException


@lru_cache(maxsize=1)
def _settings():
    base = os.environ["NEON_AUTH_BASE_URL"].rstrip("/")
    parts = urlsplit(base)
    jwks_url = os.environ.get("NEON_AUTH_JWKS_URL") or f"{base}/.well-known/jwks.json"
    # Neon Auth sets both `iss` and `aud` to the origin of the auth URL.
    return f"{parts.scheme}://{parts.netloc}", jwt.PyJWKClient(jwks_url, cache_keys=True, lifespan=600, timeout=10)


def verify_token(token):
    origin, jwks = _settings()
    key = jwks.get_signing_key_from_jwt(token).key
    return jwt.decode(
        token,
        key,
        algorithms=["EdDSA"],
        issuer=origin,
        audience=origin,
        # `iat` is informational: checking it rejects good tokens when this clock runs slow.
        # Expiry is still enforced.
        options={"require": ["exp", "sub", "iss", "aud"], "verify_iat": False},
        leeway=10,
    )


def current_user(authorization: str = Header(default="")):
    scheme, _, token = authorization.partition(" ")
    unauthorized = HTTPException(401, "Sign in required")
    if scheme.lower() != "bearer" or not token or len(token) > 4096:
        raise unauthorized
    try:
        claims = verify_token(token)
        user_id = UUID(str(claims["sub"]))
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Sign-in service unavailable") from None
    except (jwt.PyJWTError, ValueError):
        raise unauthorized from None
    if claims.get("banned"):
        raise HTTPException(403, "Account disabled")
    return {"id": user_id, "name": str(claims.get("name") or "Citizen")[:120]}
