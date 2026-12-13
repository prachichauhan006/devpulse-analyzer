from pydantic import BaseModel


class HeatmapDay(BaseModel):
    date: str
    count: int


class LanguageShare(BaseModel):
    name: str
    percent: float


class HealthComponent(BaseModel):
    key: str
    label: str
    score: int | None  # None means there was not enough data for this metric
    weight: float  # normalized weight in percent
    explanation: str


class HealthBreakdown(BaseModel):
    score: int
    components: list[HealthComponent]


class InsightsResponse(BaseModel):
    full_name: str
    health: HealthBreakdown
    heatmap: list[HeatmapDay]
    current_streak: int
    longest_streak: int
    commits_by_weekday: list[int]  # Monday..Sunday
    days_since_last_commit: int | None
    bus_factor: int | None
    top_contributors: list[dict]
    median_pr_cycle_hours: float | None
    median_first_review_hours: float | None
    pr_merge_rate: float | None  # percent of recently closed PRs that were merged
    median_issue_resolution_hours: float | None
    languages: list[LanguageShare]
