import base64
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException, Request
from jwt import InvalidTokenError

from app.core.config import settings

SESSION_COOKIE = "devpulse_session"
STATE_COOKIE = "devpulse_oauth_state"
_revoked_sessions: dict[str, datetime] = {}


def _fernet() -> Fernet:
    key = base64.urlsafe_b64encode(hashlib.sha256(settings.jwt_secret.encode()).digest())
    return Fernet(key)


def create_session(access_token: str, user_id: int) -> tuple[str, str]:
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=settings.jwt_expiry_hours)
    session_id = secrets.token_urlsafe(24)
    cookie = jwt.encode(
        {
            "sub": str(user_id),
            "access": _fernet().encrypt(access_token.encode()).decode(),
            "jti": session_id,
            "iat": now,
            "exp": expires_at,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )
    return cookie, session_id


def get_session(request: Request) -> tuple[str, str]:
    encoded = request.cookies.get(SESSION_COOKIE)
    if not encoded:
        raise HTTPException(status_code=401, detail="Authentication required")

    try:
        payload = jwt.decode(encoded, settings.jwt_secret, algorithms=["HS256"])
        session_id = payload["jti"]
        expiry = _revoked_sessions.get(session_id)
        if expiry:
            if expiry > datetime.now(timezone.utc):
                raise HTTPException(status_code=401, detail="Session has been logged out")
            _revoked_sessions.pop(session_id, None)
        token = _fernet().decrypt(payload["access"].encode()).decode()
        return token, payload["sub"]
    except (InvalidTokenError, InvalidToken, KeyError, ValueError) as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired session") from exc


def revoke_session(request: Request) -> None:
    encoded = request.cookies.get(SESSION_COOKIE)
    if not encoded:
        return
    try:
        payload = jwt.decode(
            encoded,
            settings.jwt_secret,
            algorithms=["HS256"],
            options={"verify_exp": False},
        )
        session_id = payload.get("jti")
        expiry = payload.get("exp")
        if session_id and expiry:
            _revoked_sessions[session_id] = datetime.fromtimestamp(expiry, timezone.utc)
    except InvalidTokenError:
        return
