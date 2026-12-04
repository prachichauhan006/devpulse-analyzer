from fastapi import APIRouter, Query

from app.schemas.github import RepositoryResponse, RepositoryStatsResponse
from app.services.github_service import get_repositories, get_repository_stats

router = APIRouter(tags=["repositories"])


@router.get("/repos", response_model=list[RepositoryResponse])
def read_repositories(token: str = Query(...)) -> list[RepositoryResponse]:
    return get_repositories(token)


@router.get(
    "/repo/{owner}/{repo}/stats",
    response_model=RepositoryStatsResponse,
)
def read_repository_stats(
    owner: str,
    repo: str,
    token: str = Query(...),
) -> RepositoryStatsResponse:
    return get_repository_stats(token, owner, repo)
