import asyncio
from datetime import date

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.core.session import SESSION_COOKIE, create_session
from app.db.base import Base
from app.db.session import get_db
from app.models import User
from app.routers import repositories
from app.schemas.github import ActivityPoint, RepositoryStatsResponse
from app.services import analytics_service as a
from app.services import github_service
from app.services.cache import InMemoryCache
from main import app


def test_bus_factor() -> None:
    assert a.bus_factor([]) is None
    assert a.bus_factor([0, 0]) is None
    assert a.bus_factor([90, 5, 5]) == 1  # one person wrote most of the code
    assert a.bus_factor([30, 30, 30, 10]) == 2
    assert a.bus_factor([25, 25, 25, 25]) == 2


def test_streaks_count_consecutive_active_days() -> None:
    today = date(2026, 12, 10)
    daily = {"2026-12-10": 2, "2026-12-09": 1, "2026-12-08": 3, "2026-12-01": 1, "2026-11-30": 1}
    assert a.compute_streaks(daily, today) == (3, 3)


def test_streak_survives_until_a_day_is_missed() -> None:
    today = date(2026, 12, 10)
    assert a.compute_streaks({"2026-12-09": 1, "2026-12-08": 1}, today) == (2, 2)
    assert a.compute_streaks({"2026-12-07": 1}, today) == (0, 1)
    assert a.compute_streaks({}, today) == (0, 0)


def test_heatmap_has_fixed_length_and_zero_fills() -> None:
    heatmap = a.build_heatmap({"2026-12-10": 4}, date(2026, 12, 10))
    assert len(heatmap) == a.HEATMAP_DAYS
    assert heatmap[-1].count == 4 and heatmap[-1].date == "2026-12-10"
    assert heatmap[0].count == 0


def test_language_breakdown_groups_the_tail_as_other() -> None:
    shares = a.language_breakdown({f"L{i}": 100 - i for i in range(8)}, top=3)
    assert [item.name for item in shares] == ["L0", "L1", "L2", "Other"]
    assert round(sum(item.percent for item in shares)) == 100
    assert a.language_breakdown({}) == []


def test_parse_weights() -> None:
    assert a.parse_weights(None) == a.DEFAULT_WEIGHTS
    assert a.parse_weights("activity=60,team=10")["activity"] == 60
    for bad in ("speed=10", "activity=abc", "activity=-5", "activity=0,team=0,pr_flow=0,freshness=0"):
        with pytest.raises(ValueError):
            a.parse_weights(bad)


def _health(**overrides):
    values = dict(
        commits_30d=30,
        contributors=5,
        bus=3,
        merge_rate=100.0,
        cycle_hours=12.0,
        days_since_last_commit=0,
    )
    values.update(overrides)
    return a.compute_health(**values)


def test_perfect_repository_scores_100() -> None:
    assert _health().score == 100


def test_dead_repository_scores_low() -> None:
    result = _health(commits_30d=0, contributors=1, bus=1, merge_rate=0.0, cycle_hours=500.0, days_since_last_commit=90)
    assert result.score < 15


def test_missing_pr_data_rescales_weights_instead_of_penalizing() -> None:
    result = _health(merge_rate=None, cycle_hours=None)
    pr_flow = next(item for item in result.components if item.key == "pr_flow")
    assert pr_flow.score is None and pr_flow.weight == 0
    assert round(sum(item.weight for item in result.components)) == 100
    assert result.score == 100


def test_custom_weights_change_the_score() -> None:
    quiet = dict(commits_30d=0, days_since_last_commit=45)
    default = _health(**quiet).score
    activity_heavy = a.compute_health(
        commits_30d=0,
        contributors=5,
        bus=3,
        merge_rate=100.0,
        cycle_hours=12.0,
        days_since_last_commit=45,
        weights=a.parse_weights("activity=90,team=5,pr_flow=5,freshness=0"),
    ).score
    assert activity_heavy < default


def test_github_get_handles_empty_responses(monkeypatch) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/empty-contributors":
            return httpx.Response(204)
        return httpx.Response(409, json={"message": "Git Repository is empty."})

    async def run() -> None:
        monkeypatch.setattr(github_service, "get_cache", lambda: InMemoryCache())
        async with httpx.AsyncClient(
            base_url="https://api.github.com", transport=httpx.MockTransport(handler)
        ) as client:
            data, _ = await github_service._github_get(client, "t", "/empty-contributors")
            assert data == []
            with pytest.raises(HTTPException) as error:
                await github_service._github_get(client, "t", "/empty-commits")
            assert error.value.status_code == 409

    asyncio.run(run())


def test_insights_route_updates_latest_snapshot_and_validates_weights(monkeypatch) -> None:
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)

    def override_db():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    with Session(engine) as db:
        db.add(User(id=7, login="owner", name=None, avatar_url="https://example.test/a"))
        db.commit()

    stats = RepositoryStatsResponse(
        repository_id=5, full_name="owner/project", description=None, private=False,
        commits_30d=1, open_prs=0, closed_prs=0, contributors=1,
        activity=[ActivityPoint(date="2026-12-04", commits=1)], recent_commits=[], pr_list=[],
        health_score=10, language="Python", stars=0, forks=0,
    )

    async def fake_stats(token, owner, repo):
        return stats

    async def fake_insights(token, owner, repo, weights):
        return a.InsightsResponse(
            full_name="owner/project",
            health=a.compute_health(10, 1, 1, None, None, 2, weights),
            heatmap=a.build_heatmap({}, date(2026, 12, 10)),
            current_streak=1, longest_streak=2, commits_by_weekday=[0] * 7,
            days_since_last_commit=2, bus_factor=1, top_contributors=[],
            median_pr_cycle_hours=None, median_first_review_hours=None,
            pr_merge_rate=None, median_issue_resolution_hours=None, languages=[],
        )

    monkeypatch.setattr(repositories, "get_repository_stats", fake_stats)
    monkeypatch.setattr(repositories, "get_repository_insights", fake_insights)
    cookie, _ = create_session("tok", 7)
    try:
        with TestClient(app) as client:
            client.cookies.set(SESSION_COOKIE, cookie)
            client.get("/repo/owner/project/stats")
            insights = client.get("/repo/owner/project/insights")
            history = client.get("/repos/owner/project/history")
            bad = client.get("/repo/owner/project/insights?weights=speed=10")
    finally:
        app.dependency_overrides.clear()

    assert insights.status_code == 200
    latest = history.json()["snapshots"][-1]
    assert latest["health_score"] == insights.json()["health"]["score"]
    assert latest["metrics"]["insights"]["bus_factor"] == 1
    assert bad.status_code == 422
