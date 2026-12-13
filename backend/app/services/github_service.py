import asyncio
import logging
import hashlib
import json
import re
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import parse_qs, urlparse

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.schemas.github import (
    ActivityPoint,
    PullRequestSummary,
    RecentCommit,
    RepositoryResponse,
    RepositoryStatsResponse,
    UserResponse,
)
from app.services.cache import get_cache

_GITHUB_API_URL = "https://api.github.com"
_STALE_CACHE_TTL_SECONDS = 86_400


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        base_url=_GITHUB_API_URL,
        headers={
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "DevPulse",
        },
        timeout=httpx.Timeout(20.0),
    )


def _cache_key(token: str, url: str, params: dict[str, Any] | None) -> str:
    token_fingerprint = hashlib.sha256(token.encode()).hexdigest()[:20]
    request_key = json.dumps([url, params or {}], sort_keys=True, separators=(",", ":"))
    request_fingerprint = hashlib.sha256(request_key.encode()).hexdigest()
    return f"github:{token_fingerprint}:{request_fingerprint}"


logger = logging.getLogger(__name__)
_OPTIONAL_STATUSES = (403, 409, 410, 422)  # not 404: that would hide real bugs


async def _optional(awaitable, default):
    """Secondary metrics (contributors, PR counts...) should not break the whole dashboard."""
    try:
        return await awaitable
    except HTTPException as exc:
        if exc.status_code in _OPTIONAL_STATUSES:
            logger.warning("Optional GitHub data skipped: %s", exc.detail)
            return default
        raise


def _raise_github_error(response: httpx.Response) -> None:
    if response.status_code == 429 or (
        response.status_code == 403
        and (
            response.headers.get("X-RateLimit-Remaining") == "0"
            or response.headers.get("Retry-After") is not None
        )
    ):
        reset = response.headers.get("X-RateLimit-Reset")
        retry_after = response.headers.get("Retry-After")
        if not retry_after and reset:
            retry_after = str(max(1, int(reset) - int(time.time())))
        raise HTTPException(
            status_code=429,
            detail="GitHub API rate limit reached. Try again after the indicated delay.",
            headers={"Retry-After": retry_after or "60"},
        )
    if response.status_code == 401:
        raise HTTPException(status_code=401, detail="GitHub authorization has expired")
    if response.status_code == 403:
        raise HTTPException(
            status_code=403,
            detail="GitHub denied access. Check repository permissions.",
        )
    if response.status_code == 404:
        raise HTTPException(
            status_code=404,
            detail=f"GitHub repository or resource not found ({response.request.url.path})",
        )
    if response.status_code == 422:
        raise HTTPException(status_code=422, detail="GitHub could not process this request")
    if response.status_code == 409:
        raise HTTPException(status_code=409, detail="Repository is empty")
    raise HTTPException(status_code=502, detail="GitHub API request failed")


async def _github_get(
    client: httpx.AsyncClient,
    token: str,
    url: str,
    params: dict[str, Any] | None = None,
) -> tuple[Any, str]:
    cache = get_cache()
    key = _cache_key(token, url, params)
    cached = await cache.get(key)
    headers = {"Authorization": f"Bearer {token}"}
    now = int(time.time())

    if cached and cached.get("fresh_until", 0) > now:
        return cached["data"], cached.get("link", "")
    if cached and cached.get("etag"):
        headers["If-None-Match"] = cached["etag"]

    try:
        response = await client.get(url, params=params, headers=headers)
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="GitHub API request timed out") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Could not connect to GitHub API") from exc

    if response.status_code == 304 and cached:
        cached["fresh_until"] = now + settings.cache_ttl_seconds
        cached["link"] = response.headers.get("Link", cached.get("link", ""))
        await cache.set(key, cached, _STALE_CACHE_TTL_SECONDS)
        return cached["data"], cached["link"]

    if response.is_error:
        _raise_github_error(response)

    if response.status_code == 204:
        data = []  # e.g. contributors of an empty repository
    else:
        try:
            data = response.json()
        except ValueError as exc:
            raise HTTPException(status_code=502, detail="GitHub API returned invalid JSON") from exc

    envelope = {
        "data": data,
        "etag": response.headers.get("ETag"),
        "link": response.headers.get("Link", ""),
        "fresh_until": now + settings.cache_ttl_seconds,
    }
    await cache.set(key, envelope, _STALE_CACHE_TTL_SECONDS)
    return data, envelope["link"]


def _relation(link_header: str, relation: str) -> str | None:
    match = re.search(rf'<([^>]+)>;\s*rel="{re.escape(relation)}"', link_header)
    return match.group(1) if match else None


def _last_page(link_header: str, fallback: int) -> int:
    last = _relation(link_header, "last")
    if not last:
        return fallback
    page = parse_qs(urlparse(last).query).get("page", [])
    return int(page[0]) if page and page[0].isdigit() else fallback


def _parse_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed


async def get_user(token: str) -> UserResponse:
    async with _client() as client:
        user, _ = await _github_get(client, token, "/user")
    return UserResponse(
        id=user["id"],
        login=user["login"],
        name=user.get("name"),
        avatar_url=user["avatar_url"],
    )


async def get_repositories(token: str) -> list[RepositoryResponse]:
    async with _client() as client:
        repositories, _ = await _github_get(
            client,
            token,
            "/user/repos",
            {"sort": "updated", "type": "owner", "per_page": 20, "page": 1},
        )
    return [
        RepositoryResponse(
            id=repository["id"],
            name=repository["name"],
            full_name=repository["full_name"],
            description=repository.get("description"),
            language=repository.get("language"),
            stargazers_count=repository["stargazers_count"],
            forks_count=repository["forks_count"],
            private=repository["private"],
        )
        for repository in repositories
    ]


async def _count_recent_commits(
    client: httpx.AsyncClient,
    token: str,
    owner: str,
    repository: str,
    since: datetime,
) -> tuple[int, defaultdict[str, int], list[RecentCommit]]:
    count = 0
    daily: defaultdict[str, int] = defaultdict(int)
    recent: list[RecentCommit] = []
    path: str | None = f"/repos/{owner}/{repository}/commits"
    params: dict[str, Any] | None = {
        "since": since.isoformat().replace("+00:00", "Z"),
        "per_page": 100,
        "page": 1,
    }

    while path:
        try:
            commits, link = await _github_get(client, token, path, params)
        except HTTPException as exc:
            if exc.status_code == 409:  # empty repository
                break
            raise
        oldest_date: datetime | None = None
        for item in commits:
            commit = item.get("commit", {})
            author = commit.get("author") or {}
            committed_at = _parse_datetime(author.get("date"))
            if committed_at:
                oldest_date = committed_at
                if committed_at < since:
                    continue
                daily[committed_at.astimezone(timezone.utc).strftime("%Y-%m-%d")] += 1
            count += 1
            if len(recent) < 5:
                recent.append(
                    RecentCommit(
                        sha=item["sha"][:7],
                        message=(commit.get("message") or "").split("\n")[0][:80],
                        author=author.get("name"),
                        date=committed_at,
                    )
                )

        if oldest_date and oldest_date < since:
            break
        path = _relation(link, "next")
        params = None

    return count, daily, recent


async def _search_count(
    client: httpx.AsyncClient,
    token: str,
    owner: str,
    repository: str,
    state: str,
) -> int:
    result, _ = await _github_get(
        client,
        token,
        "/search/issues",
        {"q": f"repo:{owner}/{repository} is:pr is:{state}", "per_page": 1},
    )
    return int(result["total_count"])


async def _count_contributors(
    client: httpx.AsyncClient,
    token: str,
    owner: str,
    repository: str,
) -> int:
    contributors, link = await _github_get(
        client,
        token,
        f"/repos/{owner}/{repository}/contributors",
        {"per_page": 1, "page": 1},
    )
    return _last_page(link, len(contributors))


async def _recent_pull_requests(
    client: httpx.AsyncClient,
    token: str,
    owner: str,
    repository: str,
) -> list[PullRequestSummary]:
    pull_requests, _ = await _github_get(
        client,
        token,
        f"/repos/{owner}/{repository}/pulls",
        {"state": "all", "sort": "created", "direction": "desc", "per_page": 10},
    )
    return [
        PullRequestSummary(
            number=pull["number"],
            title=pull["title"][:70],
            state=pull["state"],
            user=pull["user"]["login"],
            created_at=pull["created_at"],
            merged=pull.get("merged_at") is not None,
        )
        for pull in pull_requests
    ]


async def get_repository_stats(
    token: str,
    owner: str,
    repository: str,
) -> RepositoryStatsResponse:
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=30)

    async with _client() as client:
        (
            repo_data,
            commit_result,
            open_prs,
            closed_prs,
            contributors,
            pull_requests,
        ) = await asyncio.gather(
            _github_get(client, token, f"/repos/{owner}/{repository}"),
            _count_recent_commits(client, token, owner, repository, since),
            _optional(_search_count(client, token, owner, repository, "open"), 0),
            _optional(_search_count(client, token, owner, repository, "closed"), 0),
            _optional(_count_contributors(client, token, owner, repository), 0),
            _optional(_recent_pull_requests(client, token, owner, repository), []),
        )

    repo_data, _ = repo_data  # _github_get returns (data, link_header)
    commit_count, daily, recent_commits = commit_result
    activity = [
        ActivityPoint(
            date=(now - timedelta(days=13 - index)).strftime("%Y-%m-%d"),
            commits=daily.get(
                (now - timedelta(days=13 - index)).strftime("%Y-%m-%d"),
                0,
            ),
        )
        for index in range(14)
    ]
    health_score = min(
        100,
        max(
            0,
            (min(commit_count, 30) / 30) * 40
            + (min(contributors, 5) / 5) * 30
            + (30 if closed_prs > open_prs else 10),
        ),
    )

    return RepositoryStatsResponse(
        repository_id=repo_data["id"],
        full_name=repo_data["full_name"],
        description=repo_data.get("description"),
        private=repo_data["private"],
        commits_30d=commit_count,
        open_prs=open_prs,
        closed_prs=closed_prs,
        contributors=contributors,
        activity=activity,
        recent_commits=recent_commits,
        pr_list=pull_requests,
        health_score=round(health_score),
        language=repo_data.get("language"),
        stars=repo_data["stargazers_count"],
        forks=repo_data["forks_count"],
    )
