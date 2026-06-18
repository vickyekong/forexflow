"""ForexFlow application configuration."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "ForexFlow API"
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

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
