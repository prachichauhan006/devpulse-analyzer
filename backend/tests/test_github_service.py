import asyncio
from datetime import datetime, timedelta, timezone

import httpx
import pytest
from fastapi import HTTPException
from redis.exceptions import ConnectionError as RedisConnectionError

from app.core.config import settings
from app.services import github_service
from app.services.cache import FallbackCache, InMemoryCache


def test_conditional_request_uses_etag_and_cached_body(monkeypatch) -> None:
    calls = []
    cache = InMemoryCache()

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        if request.headers.get("If-None-Match") == '"v1"':
            return httpx.Response(304, headers={"ETag": '"v1"'})
        return httpx.Response(200, json={"login": "dev"}, headers={"ETag": '"v1"'})

    async def run() -> None:
        monkeypatch.setattr(github_service, "get_cache", lambda: cache)
        monkeypatch.setattr(settings, "cache_ttl_seconds", 0)
        async with httpx.AsyncClient(
            base_url="https://api.github.com",
            transport=httpx.MockTransport(handler),
        ) as client:
            first, _ = await github_service._github_get(client, "secret-test-token", "/user")
            second, _ = await github_service._github_get(client, "secret-test-token", "/user")
        assert first == second == {"login": "dev"}

    asyncio.run(run())
    assert len(calls) == 2
    assert calls[1].headers["If-None-Match"] == '"v1"'


def test_commit_pagination_stops_after_window_boundary(monkeypatch) -> None:
    now = datetime.now(timezone.utc)
    newer = (now - timedelta(days=1)).isoformat()
    older = (now - timedelta(days=40)).isoformat()
    calls = []

    def commit(date: str, sha: str) -> dict:
        return {
            "sha": sha,
            "commit": {
                "message": "message",
                "author": {"name": "Dev", "date": date},
            },
        }

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        if request.url.params.get("page") == "2":
            return httpx.Response(200, json=[commit(older, "old")])
        next_page = "https://api.github.com/repos/o/r/commits?per_page=100&page=2"
        return httpx.Response(
            200,
            json=[commit(newer, "new")],
            headers={"Link": f'<{next_page}>; rel="next"'},
        )

    async def run() -> tuple[int, list]:
        monkeypatch.setattr(github_service, "get_cache", lambda: InMemoryCache())
        async with httpx.AsyncClient(
            base_url="https://api.github.com",
            transport=httpx.MockTransport(handler),
        ) as client:
            return await github_service._count_recent_commits(
                client,
                "secret-test-token",
                "o",
                "r",
                now - timedelta(days=30),
            )

    count, daily, recent = asyncio.run(run())
    assert count == 1
    assert sum(daily.values()) == 1
    assert len(recent) == 1
    assert len(calls) == 2


def test_github_rate_limit_is_reported_with_retry_delay() -> None:
    response = httpx.Response(
        403,
        headers={"X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "1796390000"},
    )
    with pytest.raises(HTTPException) as error:
        github_service._raise_github_error(response)

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"].isdigit()


def test_unavailable_redis_uses_memory_fallback() -> None:
    class UnavailableRedis:
        async def get(self, key: str) -> dict | None:
            raise RedisConnectionError()

        async def set(self, key: str, value: dict, ttl: int) -> None:
            raise RedisConnectionError()

    cache = FallbackCache(UnavailableRedis(), InMemoryCache())

    async def run() -> dict[str, str] | None:
        await cache.set("key", {"value": "cached"}, 60)
        return await cache.get("key")

    assert asyncio.run(run()) == {"value": "cached"}


def test_stats_survive_a_failing_secondary_call(monkeypatch) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path == "/repos/o/r":
            return httpx.Response(200, json={"id": 1, "full_name": "o/r", "description": None, "private": False,
                                             "language": "Python", "stargazers_count": 2, "forks_count": 0})
        if path.endswith("/contributors"):
            return httpx.Response(403, json={"message": "The history or contributor list is too large"})
        if path == "/repos/o/r/commits":
            return httpx.Response(200, json=[{"sha": "abcdef123", "commit": {"message": "hi", "author": {"name": "D", "date": datetime.now(timezone.utc).isoformat()}}}])
        if path == "/search/issues":
            return httpx.Response(200, json={"total_count": 3})
        return httpx.Response(200, json=[])

    async def run():
        monkeypatch.setattr(github_service, "get_cache", lambda: InMemoryCache())
        monkeypatch.setattr(
            github_service, "_client",
            lambda: httpx.AsyncClient(base_url="https://api.github.com", transport=httpx.MockTransport(handler)),
        )
        return await github_service.get_repository_stats("tok", "o", "r")

    stats = asyncio.run(run())
    assert stats.contributors == 0 and stats.open_prs == 3 and stats.full_name == "o/r"
    assert stats.commits_30d == 1  # commits must come from /repos/{owner}/{repo}/commits


def test_missing_repository_reports_the_github_path(monkeypatch) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404, json={"message": "Not Found"})

    async def run():
        monkeypatch.setattr(github_service, "get_cache", lambda: InMemoryCache())
        monkeypatch.setattr(
            github_service, "_client",
            lambda: httpx.AsyncClient(base_url="https://api.github.com", transport=httpx.MockTransport(handler)),
        )
        await github_service.get_repository_stats("tok", "o", "missing")

    with pytest.raises(HTTPException) as error:
        asyncio.run(run())
    assert error.value.status_code == 404 and "/repos/o/missing" in error.value.detail
