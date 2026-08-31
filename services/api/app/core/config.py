"""Trigga FX application configuration."""

import os
from functools import lru_cache
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Trigga FX API"
    app_url: str = "http://localhost:3000"
    debug: bool = False

    database_url: str = "postgresql+asyncpg://forexflow:changeme@localhost:5432/forexflow"
    redis_url: str = "redis://localhost:6379/0"

    jwt_secret: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    jwt_refresh_expire_days: int = 30

    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_starter: str = ""
    stripe_price_pro: str = ""
    stripe_price_enterprise: str = ""

    oanda_api_key: str = ""
    oanda_account_id: str = ""
    oanda_env: str = "practice"
    alpha_vantage_api_key: str = ""
    tradingview_webhook_secret: str = ""

    telegram_bot_token: str = ""
    telegram_default_chat_id: str = ""
    telegram_chat_id: str = ""  # alias for default chat id

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "noreply@forexflow.io"

    market_stream_interval_sec: int = 15
    ml_confidence_threshold: float = 0.65
    ml_model_path: str = "/app/models"

    max_daily_drawdown_pct: float = 5.0
    max_risk_per_trade_pct: float = 1.0
    max_open_trades: int = 5
    max_spread_pips: float = 3.0

    @staticmethod
    def _normalize_database_url(url: str) -> str:
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgresql://") and "+asyncpg" not in url:
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)

        parsed = urlparse(url)
        query = parse_qs(parsed.query)
        for key in ("channel_binding", "sslmode", "sslrootcert", "options"):
            query.pop(key, None)
        clean_query = urlencode({k: v[0] for k, v in query.items()})
        return urlunparse(parsed._replace(query=clean_query))

    @field_validator("database_url", mode="before")
    @classmethod
    def normalize_database_field(cls, value):
        if isinstance(value, str):
            return cls._normalize_database_url(value)
        return value

    @model_validator(mode="before")
    @classmethod
    def resolve_cloud_env(cls, values):
        if not isinstance(values, dict):
            return values

        if not values.get("database_url") or "localhost" in str(values.get("database_url", "")):
            for key in ("DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL"):
                raw = os.getenv(key)
                if raw:
                    values["database_url"] = cls._normalize_database_url(raw)
                    break

        if not values.get("redis_url") or values.get("redis_url") == "redis://localhost:6379/0":
            for key in ("REDIS_URL", "KV_URL"):
                raw = os.getenv(key)
                if raw:
                    values["redis_url"] = raw
                    break

        if values.get("app_url") in (None, "http://localhost:3000"):
            app_url = os.getenv("APP_URL")
            if app_url:
                values["app_url"] = app_url
            elif os.getenv("VERCEL_PROJECT_PRODUCTION_URL"):
                values["app_url"] = f"https://{os.getenv('VERCEL_PROJECT_PRODUCTION_URL')}"

        if values.get("jwt_secret") in (None, "change-me") and os.getenv("JWT_SECRET"):
            values["jwt_secret"] = os.getenv("JWT_SECRET")

        if os.getenv("VERCEL") and values.get("jwt_secret") in (None, "change-me"):
            raise ValueError("JWT_SECRET must be set to a strong value in production")

        return values


@lru_cache
def get_settings() -> Settings:
    return Settings()
