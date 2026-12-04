from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    github_client_id: str = ""
    github_client_secret: str = ""
    github_redirect_uri: str = "http://127.0.0.1:8000/auth/callback"
    frontend_url: str = "http://localhost:5173"
    cors_origins: list[str] = ["http://localhost:5173"]
    jwt_secret: str = "devpulse-local-development-secret-change-in-production"
    jwt_expiry_hours: int = 168
    app_environment: str = "development"
    database_url: str = "sqlite:///./devpulse.db"
    redis_url: str | None = None
    cache_ttl_seconds: int = 300

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def require_production_secret(self) -> "Settings":
        if self.app_environment == "production" and (
            self.jwt_secret == "devpulse-local-development-secret-change-in-production"
            or len(self.jwt_secret) < 32
        ):
            raise ValueError("Set a strong JWT_SECRET before running in production")
        return self

    @property
    def secure_cookies(self) -> bool:
        return self.app_environment == "production" or self.frontend_url.startswith("https://")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
