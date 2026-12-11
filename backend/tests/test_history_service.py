from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.base import Base
from app.schemas.github import (
    ActivityPoint,
    RepositoryResponse,
    RepositoryStatsResponse,
    UserResponse,
)
from app.services.history_service import (
    get_history,
    get_repository,
    save_snapshot,
    upsert_repositories,
    upsert_user,
)


def test_analysis_snapshots_are_saved_and_scoped_to_owner() -> None:
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        user = upsert_user(
            db,
            UserResponse(id=12, login="dev", name="Dev", avatar_url="https://example.test/a.png"),
        )
        upsert_repositories(
            db,
            user.id,
            [
                RepositoryResponse(
                    id=456,
                    name="project",
                    full_name="dev/project",
                    description=None,
                    language="Python",
                    stargazers_count=4,
                    forks_count=0,
                    private=False,
                )
            ],
        )
        repository = get_repository(db, user.id, "dev/project")
        assert repository is not None

        stats = RepositoryStatsResponse(
            repository_id=456,
            full_name="dev/project",
            description=None,
            private=False,
            commits_30d=2,
            open_prs=1,
            closed_prs=3,
            contributors=2,
            activity=[ActivityPoint(date="2026-12-04", commits=2)],
            recent_commits=[],
            pr_list=[],
            health_score=64,
            language="Python",
            stars=4,
            forks=0,
        )
        snapshot = save_snapshot(db, user.id, repository, stats)

        history = get_history(db, user.id, repository)
        assert len(history) == 1
        assert history[0].id == snapshot.id
        assert history[0].health_score == 64
        assert history[0].metrics["commits_30d"] == 2
        assert get_history(db, 999, repository) == []

