"""Deeper repository analytics: PR flow, bus factor, heatmap, languages and a weighted health score.

The calculation helpers are pure functions so they are easy to unit test.
Only the fetch_* functions talk to GitHub (through the cached client in github_service).
"""
import asyncio
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from statistics import median
from typing import Any

import httpx
from fastapi import HTTPException

from app.schemas.insights import (
    HealthBreakdown,
    HealthComponent,
    HeatmapDay,
    InsightsResponse,
    LanguageShare,
)
from app.services.github_service import _client, _github_get, _optional, _parse_datetime, _relation

HEATMAP_DAYS = 84  # 12 weeks
MAX_COMMIT_PAGES = 5  # caps GitHub calls: at most 500 commits are read
REVIEW_SAMPLE = 10  # PRs checked for time-to-first-review

DEFAULT_WEIGHTS = {"activity": 35.0, "team": 20.0, "pr_flow": 25.0, "freshness": 20.0}
COMPONENT_LABELS = {
    "activity": "Commit activity",
    "team": "Team & bus factor",
    "pr_flow": "PR flow",
    "freshness": "Freshness",
}


# ---------- pure helpers ----------

def hours_between(start: datetime | None, end: datetime | None) -> float | None:
    if start is None or end is None:
        return None
    return max(0.0, (end - start).total_seconds() / 3600)


def median_or_none(values: list[float]) -> float | None:
    return round(median(values), 1) if values else None


def bus_factor(contributions: list[int]) -> int | None:
    """Smallest number of people who wrote at least half of all commits."""
    total = sum(contributions)
    if total <= 0:
        return None
    running = 0
    for index, count in enumerate(sorted(contributions, reverse=True), start=1):
        running += count
        if running * 2 >= total:
            return index
    return len(contributions)


def build_heatmap(daily: dict[str, int], today: date, days: int = HEATMAP_DAYS) -> list[HeatmapDay]:
    result = []
    for offset in range(days - 1, -1, -1):
        day = (today - timedelta(days=offset)).isoformat()
        result.append(HeatmapDay(date=day, count=daily.get(day, 0)))
    return result


def compute_streaks(daily: dict[str, int], today: date) -> tuple[int, int]:
    """Returns (current streak, longest streak) in days with at least one commit.

    A streak that ended yesterday still counts as current, so it does not reset until a day is missed.
    """
    active = {date.fromisoformat(day) for day, count in daily.items() if count > 0}
    longest = 0
    for day in active:
        if day - timedelta(days=1) not in active:
            length = 1
            while day + timedelta(days=length) in active:
                length += 1
            longest = max(longest, length)

    cursor = today if today in active else today - timedelta(days=1)
    current = 0
    while cursor in active:
        current += 1
        cursor -= timedelta(days=1)
    return current, longest


def language_breakdown(byte_counts: dict[str, int], top: int = 6) -> list[LanguageShare]:
    total = sum(byte_counts.values())
    if total <= 0:
        return []
    ranked = sorted(byte_counts.items(), key=lambda item: item[1], reverse=True)
    shares = [LanguageShare(name=name, percent=round(size * 100 / total, 1)) for name, size in ranked[:top]]
    rest = sum(size for _, size in ranked[top:])
    if rest:
        shares.append(LanguageShare(name="Other", percent=round(rest * 100 / total, 1)))
    return shares


def parse_weights(raw: str | None) -> dict[str, float]:
    """Parses 'activity=40,team=20,pr_flow=25,freshness=15'. Missing keys use defaults."""
    weights = dict(DEFAULT_WEIGHTS)
    if not raw:
        return weights
    for part in raw.split(","):
        key, _, value = part.partition("=")
        key = key.strip()
        if key not in weights:
            raise ValueError(f"Unknown weight '{key}'. Use: {', '.join(weights)}")
        try:
            number = float(value)
        except ValueError as exc:
            raise ValueError(f"Weight for '{key}' must be a number") from exc
        if number < 0 or number > 100:
            raise ValueError(f"Weight for '{key}' must be between 0 and 100")
        weights[key] = number
    if sum(weights.values()) <= 0:
        raise ValueError("At least one weight must be greater than zero")
    return weights


def _linear(value: float, best: float, worst: float) -> float:
    """100 when value <= best, 0 when value >= worst, linear in between."""
    if value <= best:
        return 100.0
    if value >= worst:
        return 0.0
    return 100.0 * (worst - value) / (worst - best)


def compute_health(
    commits_30d: int,
    contributors: int,
    bus: int | None,
    merge_rate: float | None,
    cycle_hours: float | None,
    days_since_last_commit: int | None,
    weights: dict[str, float] | None = None,
) -> HealthBreakdown:
    """Weighted health score. A metric with no data is skipped and the other weights are rescaled."""
    weights = weights or DEFAULT_WEIGHTS

    scores: dict[str, tuple[float | None, str]] = {}
    scores["activity"] = (
        min(commits_30d, 30) / 30 * 100,
        f"{commits_30d} commits in the last 30 days (30 or more is full marks).",
    )

    team = min(contributors, 5) / 5
    team_note = f"{contributors} contributor(s)"
    if bus is not None:
        team = 0.6 * team + 0.4 * (min(bus, 3) / 3)
        team_note += f", bus factor {bus} (3 or more is safest)"
    scores["team"] = (team * 100, team_note + ".")

    if merge_rate is None and cycle_hours is None:
        scores["pr_flow"] = (None, "No closed pull requests to judge yet.")
    else:
        parts, notes = [], []
        if merge_rate is not None:
            parts.append(merge_rate)
            notes.append(f"{merge_rate:.0f}% of recent closed PRs were merged")
        if cycle_hours is not None:
            parts.append(_linear(cycle_hours, 24, 336))
            notes.append(f"median PR cycle time {cycle_hours:.0f}h (under 24h is best)")
        scores["pr_flow"] = (sum(parts) / len(parts), "; ".join(notes) + ".")

    if days_since_last_commit is None:
        scores["freshness"] = (None, "No commits found.")
    else:
        scores["freshness"] = (
            _linear(days_since_last_commit, 3, 60),
            f"Last commit {days_since_last_commit} day(s) ago (within 3 days is best).",
        )

    active_total = sum(weights[key] for key, (score, _) in scores.items() if score is not None)
    components, total = [], 0.0
    for key, (score, note) in scores.items():
        share = weights[key] * 100 / active_total if score is not None and active_total else 0.0
        if score is not None:
            total += score * share / 100
        components.append(
            HealthComponent(
                key=key,
                label=COMPONENT_LABELS[key],
                score=None if score is None else round(score),
                weight=round(share, 1),
                explanation=note,
            )
        )
    return HealthBreakdown(score=round(total), components=components)


# ---------- GitHub fetchers ----------

async def _fetch_commit_days(client: httpx.AsyncClient, token: str, owner: str, repo: str, now: datetime):
    since = now - timedelta(days=HEATMAP_DAYS)
    daily: dict[str, int] = defaultdict(int)
    weekdays = [0] * 7
    path: str | None = f"/repos/{owner}/{repo}/commits"
    params: dict[str, Any] | None = {
        "since": since.isoformat().replace("+00:00", "Z"),
        "per_page": 100,
        "page": 1,
    }
    pages = 0
    try:
        while path and pages < MAX_COMMIT_PAGES:
            commits, link = await _github_get(client, token, path, params)
            pages += 1
            for item in commits:
                author = (item.get("commit") or {}).get("author") or {}
                when = _parse_datetime(author.get("date"))
                if when is None:
                    continue
                when = when.astimezone(timezone.utc)
                daily[when.strftime("%Y-%m-%d")] += 1
                weekdays[when.weekday()] += 1
            path = _relation(link, "next")
            params = None
    except HTTPException as exc:
        if exc.status_code != 409:  # GitHub returns 409 for an empty repository
            raise
    return daily, weekdays


async def _fetch_contributors(client, token, owner, repo) -> list[dict]:
    try:
        data, _ = await _github_get(client, token, f"/repos/{owner}/{repo}/contributors", {"per_page": 100})
    except HTTPException as exc:
        if exc.status_code == 404:
            return []
        raise
    return data if isinstance(data, list) else []


async def _fetch_pr_metrics(client, token, owner, repo):
    pulls, _ = await _github_get(
        client,
        token,
        f"/repos/{owner}/{repo}/pulls",
        {"state": "closed", "sort": "updated", "direction": "desc", "per_page": 30},
    )
    if not pulls:
        return None, None, None
    merged = [pull for pull in pulls if pull.get("merged_at")]
    merge_rate = len(merged) * 100 / len(pulls)
    cycle = [
        hours_between(_parse_datetime(pull["created_at"]), _parse_datetime(pull["merged_at"]))
        for pull in merged
    ]

    semaphore = asyncio.Semaphore(5)

    async def first_review_hours(pull: dict) -> float | None:
        async with semaphore:
            try:
                reviews, _ = await _github_get(
                    client, token, f"/repos/{owner}/{repo}/pulls/{pull['number']}/reviews", {"per_page": 30}
                )
            except HTTPException:
                return None
        author = (pull.get("user") or {}).get("login")
        times = [
            _parse_datetime(review.get("submitted_at"))
            for review in reviews
            if review.get("submitted_at") and (review.get("user") or {}).get("login") != author
        ]
        times = [value for value in times if value]
        return hours_between(_parse_datetime(pull["created_at"]), min(times)) if times else None

    review_hours = await asyncio.gather(*(first_review_hours(pull) for pull in merged[:REVIEW_SAMPLE]))
    return (
        merge_rate,
        median_or_none([value for value in cycle if value is not None]),
        median_or_none([value for value in review_hours if value is not None]),
    )


async def _fetch_issue_resolution(client, token, owner, repo) -> float | None:
    issues, _ = await _github_get(
        client, token, f"/repos/{owner}/{repo}/issues", {"state": "closed", "per_page": 30}
    )
    hours = [
        hours_between(_parse_datetime(issue["created_at"]), _parse_datetime(issue["closed_at"]))
        for issue in issues
        if "pull_request" not in issue and issue.get("closed_at")
    ]
    return median_or_none([value for value in hours if value is not None])


async def _fetch_languages(client, token, owner, repo) -> dict[str, int]:
    data, _ = await _github_get(client, token, f"/repos/{owner}/{repo}/languages")
    return data if isinstance(data, dict) else {}


async def get_repository_insights(
    token: str,
    owner: str,
    repo: str,
    weights: dict[str, float] | None = None,
) -> InsightsResponse:
    now = datetime.now(timezone.utc)
    today = now.date()

    async with _client() as client:
        (daily, weekdays), contributors, pr_metrics, issue_hours, languages = await asyncio.gather(
            _fetch_commit_days(client, token, owner, repo, now),
            _optional(_fetch_contributors(client, token, owner, repo), []),
            _optional(_fetch_pr_metrics(client, token, owner, repo), (None, None, None)),
            _optional(_fetch_issue_resolution(client, token, owner, repo), None),
            _optional(_fetch_languages(client, token, owner, repo), {}),
        )

    merge_rate, cycle_hours, review_hours = pr_metrics
    commits_30d = sum(count for day, count in daily.items() if date.fromisoformat(day) > today - timedelta(days=30))
    active_days = [date.fromisoformat(day) for day, count in daily.items() if count > 0]
    days_since = (today - max(active_days)).days if active_days else None
    bus = bus_factor([person.get("contributions", 0) for person in contributors])
    current, longest = compute_streaks(daily, today)

    health = compute_health(
        commits_30d=commits_30d,
        contributors=len(contributors),
        bus=bus,
        merge_rate=merge_rate,
        cycle_hours=cycle_hours,
        days_since_last_commit=days_since,
        weights=weights,
    )
    return InsightsResponse(
        full_name=f"{owner}/{repo}",
        health=health,
        heatmap=build_heatmap(daily, today),
        current_streak=current,
        longest_streak=longest,
        commits_by_weekday=weekdays,
        days_since_last_commit=days_since,
        bus_factor=bus,
        top_contributors=[
            {"login": person.get("login"), "contributions": person.get("contributions", 0)}
            for person in contributors[:5]
        ],
        median_pr_cycle_hours=cycle_hours,
        median_first_review_hours=review_hours,
        pr_merge_rate=None if merge_rate is None else round(merge_rate, 1),
        median_issue_resolution_hours=issue_hours,
        languages=language_breakdown(languages),
    )
