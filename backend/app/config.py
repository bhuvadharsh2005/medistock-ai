from __future__ import annotations

from datetime import date
from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENV: str = "development"
    ALLOW_DEV_TOKEN: bool = True
    DATABASE_URL: str = "sqlite:///./medistock.db"
    JWT_SECRET: str = "dev-only-medistock-secret-change-in-prod"
    JWT_ALGORITHM: str = "HS256"
    INTERNAL_JOB_SECRET: str = "dev-only-job-secret-change-in-prod"
    DEMO_USER_PASSWORD: str = "medistock-demo"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    REFERENCE_DATE: date = Field(default_factory=date.today)

    def validate_production_secrets(self) -> None:
        if self.ENV.lower() == "production":
            if self.JWT_SECRET.startswith("dev-only-") or len(self.JWT_SECRET) < 16:
                raise RuntimeError("Production startup blocked: JWT_SECRET must be set to a strong secret")
            if self.INTERNAL_JOB_SECRET.startswith("dev-only-") or len(self.INTERNAL_JOB_SECRET) < 16:
                raise RuntimeError("Production startup blocked: INTERNAL_JOB_SECRET must be set to a strong secret")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
