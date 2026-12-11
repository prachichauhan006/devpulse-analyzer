from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AnalysisSnapshot, Repository, User
from app.schemas.insights import InsightsResponse
from app.schemas.github import (
    AnalysisSnapshotResponse,
    RepositoryResponse,
    RepositoryStatsResponse,
    UserResponse,
)


def upsert_user(db: Session, user: UserResponse) -> User:
    record = db.get(User, user.id)
    if record is None:
        record = User(id=user.id, login=user.login, name=user.name, avatar_url=user.avatar_url)
        db.add(record)
    else:
        record.login = user.login
        record.name = user.name
        record.avatar_url = user.avatar_url
    db.commit()
    return record


def upsert_repositories(
    db: Session,
    user_id: int,
    repositories: list[RepositoryResponse],
) -> None:
    for item in repositories:
        record = db.get(Repository, item.id)
        if record is None:
            record = Repository(id=item.id, owner_id=user_id, full_name=item.full_name)
            db.add(record)
        record.owner_id = user_id
        record.full_name = item.full_name
        record.description = item.description
        record.language = item.language
        record.private = item.private
        record.stars = item.stargazers_count
        record.forks = item.forks_count
    db.commit()


def save_snapshot(
    db: Session,
    user_id: int,
    repository: Repository,
    stats: RepositoryStatsResponse,
) -> AnalysisSnapshot:
    snapshot = AnalysisSnapshot(
        user_id=user_id,
        repository_id=repository.id,
        health_score=stats.health_score,
        metrics=stats.model_dump(mode="json"),
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)
    return snapshot


def get_repository(db: Session, user_id: int, full_name: str) -> Repository | None:
    statement = select(Repository).where(
        Repository.owner_id == user_id,
        Repository.full_name == full_name,
    )
    return db.scalar(statement)


def get_history(
    db: Session,
    user_id: int,
    repository: Repository,
) -> list[AnalysisSnapshotResponse]:
    statement = (
        select(AnalysisSnapshot)
        .where(
            AnalysisSnapshot.user_id == user_id,
            AnalysisSnapshot.repository_id == repository.id,
        )
        .order_by(AnalysisSnapshot.analyzed_at.asc(), AnalysisSnapshot.id.asc())
    )
    return [
        AnalysisSnapshotResponse(
            id=snapshot.id,
            analyzed_at=snapshot.analyzed_at,
            health_score=snapshot.health_score,
            metrics=snapshot.metrics,
        )
        for snapshot in db.scalars(statement)
    ]


def apply_insights_to_latest_snapshot(
    db: Session,
    user_id: int,
    repository: Repository,
    insights: InsightsResponse,
) -> None:
    """Keeps history consistent: the newest snapshot gets the full weighted health score."""
    statement = (
        select(AnalysisSnapshot)
        .where(
            AnalysisSnapshot.user_id == user_id,
            AnalysisSnapshot.repository_id == repository.id,
        )
        .order_by(AnalysisSnapshot.analyzed_at.desc(), AnalysisSnapshot.id.desc())
        .limit(1)
    )
    snapshot = db.scalar(statement)
    if snapshot is None:
        return
    metrics = dict(snapshot.metrics)
    metrics["health_score"] = insights.health.score
    metrics["insights"] = {
        "bus_factor": insights.bus_factor,
        "median_pr_cycle_hours": insights.median_pr_cycle_hours,
        "pr_merge_rate": insights.pr_merge_rate,
        "current_streak": insights.current_streak,
        "components": [
            {"key": item.key, "score": item.score, "weight": item.weight}
            for item in insights.health.components
        ],
    }
    snapshot.health_score = insights.health.score
    snapshot.metrics = metrics
    db.commit()
