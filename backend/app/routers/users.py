from fastapi import APIRouter, Request

from app.core.rate_limit import limiter
from app.core.session import get_session
from app.schemas.github import UserResponse
from app.services.github_service import get_user

router = APIRouter(tags=["users"])


@router.get("/user", response_model=UserResponse)
@limiter.limit("60/minute")
async def read_user(request: Request) -> UserResponse:
    token, _ = get_session(request)
    return await get_user(token)
