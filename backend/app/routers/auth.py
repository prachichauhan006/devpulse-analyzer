import secrets
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.core.rate_limit import limiter
from app.core.session import (
    SESSION_COOKIE,
    STATE_COOKIE,
    create_session,
    get_session,
    revoke_session,
)
from app.schemas.github import UserResponse
from app.services.github_service import get_user
from app.services.history_service import upsert_user

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.get("/login")
@limiter.limit("10/minute")
def login(request: Request, include_private: bool = False) -> RedirectResponse:
    state = secrets.token_urlsafe(32)
    scopes = "read:user,repo" if include_private else "read:user,public_repo"
    query = urlencode(
        {
            "client_id": settings.github_client_id,
            "redirect_uri": settings.github_redirect_uri,
            "scope": scopes,
            "state": state,
        }
    )
    response = RedirectResponse(f"https://github.com/login/oauth/authorize?{query}")
    response.set_cookie(
        STATE_COOKIE,
        state,
        max_age=1800,  # GitHub sign-in with 2FA can take a while
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        path="/",
    )
    return response


def _login_error(code: str) -> RedirectResponse:
    """Sends the user back to the login page with a readable reason instead of raw JSON."""
    response = RedirectResponse(f"{settings.frontend_url.rstrip('/')}/?login_error={code}", status_code=303)
    response.delete_cookie(STATE_COOKIE, path="/")
    return response


@router.get("/callback")
@limiter.limit("10/minute")
async def callback(
    request: Request,
    code: str = Query(...),
    state: str = Query(...),
    db: Session = Depends(get_db),
) -> RedirectResponse:
    expected_state = request.cookies.get(STATE_COOKIE)
    if not expected_state:
        return _login_error("state_missing")
    if not secrets.compare_digest(expected_state, state):
        return _login_error("state_mismatch")

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://github.com/login/oauth/access_token",
                data={
                    "client_id": settings.github_client_id,
                    "client_secret": settings.github_client_secret,
                    "code": code,
                    "redirect_uri": settings.github_redirect_uri,
                },
                headers={"Accept": "application/json"},
            )
            response.raise_for_status()
            token_data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=502,
            detail="GitHub authentication could not be completed.",
        ) from exc

    access_token = token_data.get("access_token")
    if not access_token:
        raise HTTPException(status_code=400, detail="Failed to get access token")

    user = await get_user(access_token)
    upsert_user(db, user)
    session_cookie, _ = create_session(access_token, user.id)
    redirect = RedirectResponse(f"{settings.frontend_url.rstrip('/')}/dashboard")
    redirect.set_cookie(
        SESSION_COOKIE,
        session_cookie,
        max_age=settings.jwt_expiry_hours * 3600,
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        path="/",
    )
    redirect.delete_cookie(STATE_COOKIE, path="/")
    return redirect


@router.get("/me", response_model=UserResponse)
@limiter.limit("60/minute")
async def read_current_user(request: Request) -> UserResponse:
    access_token, _ = get_session(request)
    return await get_user(access_token)


@router.post("/logout", status_code=204)
@limiter.limit("20/minute")
def logout(request: Request) -> Response:
    revoke_session(request)
    response = Response(status_code=204)
    response.delete_cookie(SESSION_COOKIE, path="/")
    response.delete_cookie(STATE_COOKIE, path="/")
    return response
