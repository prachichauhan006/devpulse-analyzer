from urllib.parse import parse_qs, urlparse

from fastapi.testclient import TestClient

from app.core.session import STATE_COOKIE
from main import app


def test_login_sets_state_cookie_and_requests_minimal_scope() -> None:
    client = TestClient(app)
    response = client.get("/auth/login", follow_redirects=False)
    query = parse_qs(urlparse(response.headers["location"]).query)

    assert response.status_code == 307
    assert query["scope"] == ["read:user,public_repo"]
    assert query["state"]
    assert response.cookies.get(STATE_COOKIE) == query["state"][0]
    assert "httponly" in response.headers["set-cookie"].lower()


def test_private_repository_access_requires_opt_in() -> None:
    client = TestClient(app)
    response = client.get(
        "/auth/login",
        params={"include_private": "true"},
        follow_redirects=False,
    )
    query = parse_qs(urlparse(response.headers["location"]).query)

    assert query["scope"] == ["read:user,repo"]


def test_oauth_callback_rejects_missing_or_mismatched_state() -> None:
    client = TestClient(app)

    missing_state = client.get(
        "/auth/callback",
        params={"code": "test-code", "state": "not-the-cookie"},
        follow_redirects=False,
    )
    assert missing_state.status_code == 303
    assert missing_state.headers["location"].endswith("/?login_error=state_missing")

    client.get("/auth/login", follow_redirects=False)
    mismatched_state = client.get(
        "/auth/callback",
        params={"code": "test-code", "state": "incorrect"},
        follow_redirects=False,
    )
    assert mismatched_state.status_code == 303
    assert mismatched_state.headers["location"].endswith("/?login_error=state_mismatch")


def test_session_endpoints_require_authentication() -> None:
    response = TestClient(app).get("/auth/me")
    assert response.status_code == 401
