from datetime import datetime
from typing import Any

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
    forks_count: int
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
    repository_id: int
    full_name: str
    description: str | None
    private: bool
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


class AnalysisSnapshotResponse(BaseModel):
    id: int
    analyzed_at: datetime
    health_score: int
    metrics: dict[str, Any]


class AnalysisHistoryResponse(BaseModel):
    full_name: str
    snapshots: list[AnalysisSnapshotResponse]
