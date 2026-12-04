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
from main import app


def test_stats_analysis_is_saved_and_returned_as_history(monkeypatch) -> None:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    def override_db():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    with Session(engine) as db:
        db.add(User(id=88, login="owner", name=None, avatar_url="https://example.test/avatar"))
        db.commit()

    expected_stats = RepositoryStatsResponse(
        repository_id=999,
        full_name="owner/project",
        description=None,
        private=False,
        commits_30d=1,
        open_prs=0,
        closed_prs=1,
        contributors=1,
        activity=[ActivityPoint(date="2026-12-04", commits=1)],
        recent_commits=[],
        pr_list=[],
        health_score=41,
        language="Python",
        stars=3,
        forks=0,
    )
    async def get_stats(token, owner, repo):
        return expected_stats

    monkeypatch.setattr(repositories, "get_repository_stats", get_stats)

    cookie, _ = create_session("test-access-token", 88)
    try:
        with TestClient(app) as client:
            client.cookies.set(SESSION_COOKIE, cookie)
            stats = client.get("/repo/owner/project/stats")
            history = client.get("/repos/owner/project/history")
    finally:
        app.dependency_overrides.clear()
    assert stats.status_code == 200
    assert stats.json()["health_score"] == 41
    assert history.status_code == 200
    assert len(history.json()["snapshots"]) == 1
    assert history.json()["snapshots"][0]["health_score"] == 41
