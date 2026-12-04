from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.rate_limit import limiter
from app.core.session import get_session
from app.db.session import get_db
from app.models import Repository
from app.schemas.github import (
    AnalysisHistoryResponse,
    RepositoryResponse,
    RepositoryStatsResponse,
)
from app.services.github_service import get_repositories, get_repository_stats
from app.services.history_service import (
    get_history,
    get_repository,
    save_snapshot,
    upsert_repositories,
)

router = APIRouter(tags=["repositories"])


@router.get("/repos", response_model=list[RepositoryResponse])
@limiter.limit("30/minute")
async def read_repositories(
    request: Request,
    db: Session = Depends(get_db),
) -> list[RepositoryResponse]:
    token, user_id = get_session(request)
    repositories = await get_repositories(token)
    upsert_repositories(db, int(user_id), repositories)
    return repositories


@router.get(
    "/repo/{owner}/{repo}/stats",
    response_model=RepositoryStatsResponse,
)
@limiter.limit("30/minute")
async def read_repository_stats(
    request: Request,
    owner: str,
    repo: str,
    db: Session = Depends(get_db),
) -> RepositoryStatsResponse:
    token, user_id = get_session(request)
    stats = await get_repository_stats(token, owner, repo)
    repository = get_repository(db, int(user_id), stats.full_name)
    if repository is None:
        repository = Repository(
            id=stats.repository_id,
            owner_id=int(user_id),
            full_name=stats.full_name,
            description=stats.description,
            language=stats.language,
            private=stats.private,
            stars=stats.stars,
            forks=stats.forks,
        )
        db.add(repository)
        db.commit()
        db.refresh(repository)
    save_snapshot(db, int(user_id), repository, stats)
    return stats


@router.get(
    "/repos/{owner}/{repo}/history",
    response_model=AnalysisHistoryResponse,
)
@limiter.limit("30/minute")
def read_repository_history(
    request: Request,
    owner: str,
    repo: str,
    db: Session = Depends(get_db),
) -> AnalysisHistoryResponse:
    _, user_id = get_session(request)
    repository = get_repository(db, int(user_id), f"{owner}/{repo}")
    if repository is None:
        raise HTTPException(status_code=404, detail="Repository history not found")
    return AnalysisHistoryResponse(
        full_name=repository.full_name,
        snapshots=get_history(db, int(user_id), repository),
    )
