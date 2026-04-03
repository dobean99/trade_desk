from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="APP_", extra="ignore")

    environment: Literal["development", "test", "production"] = "development"
    app_name: str = "TradeDesk"
    secret_key: str = "change-me"
    access_token_expire_minutes: int = 60 * 24
    access_token_issuer: str = "tradedesk"
    access_token_audience: str = "tradedesk-users"
    database_url: str = "sqlite+aiosqlite:///./tradedesk.db"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])
    celery_broker_url: str = "redis://redis:6379/0"
    celery_result_backend: str = "redis://redis:6379/1"
    celery_task_always_eager: bool = False
    email_from: str = "no-reply@tradedesk.local"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @model_validator(mode="after")
    def validate_security_settings(self) -> "Settings":
        if self.environment == "production" and self.secret_key == "change-me":
            raise ValueError("APP_SECRET_KEY must be set in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
