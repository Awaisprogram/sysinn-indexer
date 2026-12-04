from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "IndexPilot API"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_PREFIX: str = "/api"

    SECRET_KEY: str = "change-me-in-production"
    TOKEN_ENCRYPTION_KEY: str = ""
    API_AUTH_KEY: str = ""

    DATABASE_URL: str = "postgresql+asyncpg://user:password@localhost:5432/indexpilot"

    CORS_ORIGINS: str = "http://localhost:3000"

    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/google/callback"
    FRONTEND_URL: str = "http://localhost:3000"

    CRAWL_DELAY_SECONDS: float = 0.5
    CRAWL_TIMEOUT_SECONDS: float = 15.0
    CRAWL_MAX_RETRIES: int = 2
    CRAWL_BATCH_SIZE: int = 20
    USER_AGENT: str = "IndexPilotBot/1.0 (+https://indexpilot.app)"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def async_database_url(self) -> str:
        url = self.DATABASE_URL
        if url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+asyncpg://", 1)
        return url

    @property
    def sync_database_url(self) -> str:
        url = self.DATABASE_URL
        if url.startswith("postgresql+asyncpg://"):
            url = url.replace("postgresql+asyncpg://", "postgresql+psycopg2://", 1)
        elif url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+psycopg2://", 1)
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()
