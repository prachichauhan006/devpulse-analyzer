from fastapi import APIRouter, Query

from app.schemas.github import UserResponse
from app.services.github_service import get_user

router = APIRouter(tags=["users"])


@router.get("/user", response_model=UserResponse)
def read_user(token: str = Query(...)) -> UserResponse:
    return get_user(token)
