"""Shared JWT authentication, password hashing, and FastAPI role dependencies."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from dataclasses import dataclass
from typing import Annotated, Literal

from fastapi import Depends, Header, HTTPException

Role = Literal["customer", "admin"]

SERVICE_TOKEN_HEADER = "X-Service-Token"
DEFAULT_JWT_SECRET = "dev-insecure-jwt-secret-change-me"
DEFAULT_SERVICE_TOKEN = "dev-insecure-service-token-change-me"
DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 24  # 24 hours


@dataclass(frozen=True)
class AuthUser:
    user_id: int
    email: str
    role: Role


def get_jwt_secret() -> str:
    return os.environ.get("JWT_SECRET") or DEFAULT_JWT_SECRET


def get_service_token() -> str:
    return os.environ.get("INTERNAL_SERVICE_TOKEN") or DEFAULT_SERVICE_TOKEN


def hash_password(password: str) -> str:
    """Hash a password with per-user random salt using stdlib scrypt."""
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored scrypt hash."""
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "scrypt":
        return False
    try:
        salt = bytes.fromhex(parts[1])
        expected = bytes.fromhex(parts[2])
    except ValueError:
        return False
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
    return hmac.compare_digest(derived, expected)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode((value + padding).encode("ascii"))


def create_access_token(
    user_id: int,
    email: str,
    role: Role,
    ttl_seconds: int = DEFAULT_TOKEN_TTL_SECONDS,
) -> str:
    """Create a standard RFC 7519 HS256 JWT."""
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "iat": now,
        "exp": now + ttl_seconds,
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(get_jwt_secret().encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> AuthUser:
    """Verify and decode an HS256 JWT, returning the authenticated user."""
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(401, "Invalid authentication token")

    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(
        get_jwt_secret().encode("utf-8"), signing_input, hashlib.sha256
    ).digest()

    try:
        actual_sig = _b64url_decode(sig_b64)
        header = json.loads(_b64url_decode(header_b64))
        payload = json.loads(_b64url_decode(payload_b64))
    except Exception as exc:
        raise HTTPException(401, "Invalid authentication token") from exc

    if not hmac.compare_digest(actual_sig, expected_sig):
        raise HTTPException(401, "Invalid authentication token")
    if header.get("alg") != "HS256":
        raise HTTPException(401, "Unsupported token algorithm")

    exp = payload.get("exp")
    if not isinstance(exp, int) or int(time.time()) >= exp:
        raise HTTPException(401, "Authentication token expired")

    sub = payload.get("sub")
    email = payload.get("email")
    role = payload.get("role")
    if not isinstance(sub, str) or not isinstance(email, str) or role not in ("customer", "admin"):
        raise HTTPException(401, "Invalid authentication token")

    try:
        user_id = int(sub)
    except ValueError as exc:
        raise HTTPException(401, "Invalid authentication token") from exc

    return AuthUser(user_id=user_id, email=email, role=role)


def _extract_bearer(authorization: str | None) -> str | None:
    if not authorization:
        return None
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(401, "Invalid Authorization header")
    return token.strip()


def get_current_user(authorization: Annotated[str | None, Header()] = None) -> AuthUser:
    token = _extract_bearer(authorization)
    if token is None:
        raise HTTPException(401, "Authentication required")
    return decode_access_token(token)


def require_admin(user: Annotated[AuthUser, Depends(get_current_user)]) -> AuthUser:
    if user.role != "admin":
        raise HTTPException(403, "Admin access required")
    return user


def require_admin_or_service(
    authorization: Annotated[str | None, Header()] = None,
    x_service_token: Annotated[str | None, Header(alias=SERVICE_TOKEN_HEADER)] = None,
) -> AuthUser | None:
    """Allow internal service-to-service calls via X-Service-Token, or an admin JWT."""
    if x_service_token is not None:
        if hmac.compare_digest(x_service_token, get_service_token()):
            return None
        raise HTTPException(401, "Invalid service token")

    token = _extract_bearer(authorization)
    if token is None:
        raise HTTPException(401, "Authentication required")
    user = decode_access_token(token)
    if user.role != "admin":
        raise HTTPException(403, "Admin access required")
    return user


def require_authenticated_or_service(
    authorization: Annotated[str | None, Header()] = None,
    x_service_token: Annotated[str | None, Header(alias=SERVICE_TOKEN_HEADER)] = None,
) -> AuthUser | None:
    """Allow internal service calls via X-Service-Token, or any authenticated user JWT."""
    if x_service_token is not None:
        if hmac.compare_digest(x_service_token, get_service_token()):
            return None
        raise HTTPException(401, "Invalid service token")

    token = _extract_bearer(authorization)
    if token is None:
        raise HTTPException(401, "Authentication required")
    return decode_access_token(token)


CurrentUserDep = Annotated[AuthUser, Depends(get_current_user)]
AdminUserDep = Annotated[AuthUser, Depends(require_admin)]
AdminOrServiceDep = Annotated[AuthUser | None, Depends(require_admin_or_service)]
AuthOrServiceDep = Annotated[AuthUser | None, Depends(require_authenticated_or_service)]
