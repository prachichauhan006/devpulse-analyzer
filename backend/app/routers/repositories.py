from fastapi import APIRouter, Request

from app.core.rate_limit import limiter
from app.core.session import get_session
from app.schemas.github import RepositoryResponse, RepositoryStatsResponse
from app.services.github_service import get_repositories, get_repository_stats

router = APIRouter(tags=["repositories"])


@router.get("/repos", response_model=list[RepositoryResponse])
@limiter.limit("30/minute")
def read_repositories(request: Request) -> list[RepositoryResponse]:
    token, _ = get_session(request)
    return get_repositories(token)


@router.get(
    "/repo/{owner}/{repo}/stats",
    response_model=RepositoryStatsResponse,
)
@limiter.limit("30/minute")
def read_repository_stats(
    request: Request,
    owner: str,
    repo: str,
) -> RepositoryStatsResponse:
    token, _ = get_session(request)
    return get_repository_stats(token, owner, repo)
