from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from github import Github
from github.GithubException import GithubException

from app.schemas.github import (
    ActivityPoint,
    PullRequestSummary,
    RecentCommit,
    RepositoryResponse,
    RepositoryStatsResponse,
    UserResponse,
)


def _github_error() -> HTTPException:
    return HTTPException(
        status_code=502,
        detail="GitHub API request failed. Please try again later.",
    )


def get_user(token: str) -> UserResponse:
    try:
        user = Github(token).get_user()
        return UserResponse(
            id=user.id,
            login=user.login,
            name=user.name,
            avatar_url=user.avatar_url,
        )
    except GithubException as exc:
        raise _github_error() from exc


def get_repositories(token: str) -> list[RepositoryResponse]:
    try:
        user = Github(token).get_user()
        return [
            RepositoryResponse(
                id=repo.id,
                name=repo.name,
                full_name=repo.full_name,
                description=repo.description,
                language=repo.language,
                stargazers_count=repo.stargazers_count,
                forks_count=repo.forks_count,
                private=repo.private,
            )
            for repo in user.get_repos(sort="updated", type="owner")[:20]
        ]
    except GithubException as exc:
        raise _github_error() from exc


def get_repository_stats(
    token: str,
    owner: str,
    repository: str,
) -> RepositoryStatsResponse:
    try:
        repo = Github(token).get_repo(f"{owner}/{repository}")
        now = datetime.now(timezone.utc)
        since = now - timedelta(days=30)
        commits = list(repo.get_commits(since=since))
        commit_count = len(commits)

        open_prs = repo.get_pulls(state="open").totalCount
        closed_prs = repo.get_pulls(state="closed").totalCount
        contributors = repo.get_contributors().totalCount

        daily_commits: defaultdict[str, int] = defaultdict(int)
        for commit in commits:
            author = commit.commit.author
            if author and author.date:
                daily_commits[author.date.astimezone(timezone.utc).strftime("%Y-%m-%d")] += 1

        activity = [
            ActivityPoint(
                date=(now - timedelta(days=13 - index)).strftime("%Y-%m-%d"),
                commits=daily_commits.get(
                    (now - timedelta(days=13 - index)).strftime("%Y-%m-%d"),
                    0,
                ),
            )
            for index in range(14)
        ]

        recent_commits = [
            RecentCommit(
                sha=commit.sha[:7],
                message=commit.commit.message.split("\n")[0][:80],
                author=commit.commit.author.name if commit.commit.author else None,
                date=commit.commit.author.date if commit.commit.author else None,
            )
            for commit in commits[:5]
        ]
        pull_requests = [
            PullRequestSummary(
                number=pull.number,
                title=pull.title[:70],
                state=pull.state,
                user=pull.user.login,
                created_at=pull.created_at,
                merged=pull.merged,
            )
            for pull in list(repo.get_pulls(state="all"))[:10]
        ]

        health_score = min(
            100,
            max(
                0,
                (min(commit_count, 30) / 30) * 40
                + (min(contributors, 5) / 5) * 30
                + (30 if closed_prs > open_prs else 10),
            ),
        )

        return RepositoryStatsResponse(
            repository_id=repo.id,
            full_name=repo.full_name,
            description=repo.description,
            private=repo.private,
            commits_30d=commit_count,
            open_prs=open_prs,
            closed_prs=closed_prs,
            contributors=contributors,
            activity=activity,
            recent_commits=recent_commits,
            pr_list=pull_requests,
            health_score=round(health_score),
            language=repo.language,
            stars=repo.stargazers_count,
            forks=repo.forks_count,
        )
    except GithubException as exc:
        raise _github_error() from exc
