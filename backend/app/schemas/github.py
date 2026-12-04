from datetime import datetime

from pydantic import BaseModel


class UserResponse(BaseModel):
    id: int
    login: str
    name: str | None
    avatar_url: str


class RepositoryResponse(BaseModel):
    id: int
    name: str
    full_name: str
    description: str | None
    language: str | None
    stargazers_count: int
    private: bool


class ActivityPoint(BaseModel):
    date: str
    commits: int


class RecentCommit(BaseModel):
    sha: str
    message: str
    author: str | None
    date: datetime | None


class PullRequestSummary(BaseModel):
    number: int
    title: str
    state: str
    user: str
    created_at: datetime
    merged: bool


class RepositoryStatsResponse(BaseModel):
    commits_30d: int
    open_prs: int
    closed_prs: int
    contributors: int
    activity: list[ActivityPoint]
    recent_commits: list[RecentCommit]
    pr_list: list[PullRequestSummary]
    health_score: int
    language: str | None
    stars: int
    forks: int
