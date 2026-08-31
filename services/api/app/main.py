"""Trigga FX FastAPI application entry point."""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.api.v1 import (
    auth,
    backtest,
    billing,
    calendar,
    dashboard,
    journal,
    market,
    marketplace,
    notifications,
    signals,
    trades,
    vault,
    webhooks,
)
from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.services.market_data.stream import live_market_stream

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    from sqlalchemy import text
    from app.core.database import engine

    try:
        async with engine.begin() as conn:
            await conn.execute(text("""
                CREATE TABLE IF NOT EXISTS webhook_endpoints (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    name VARCHAR(100) NOT NULL,
                    kind VARCHAR(20) NOT NULL,
                    url TEXT NOT NULL,
                    events JSONB DEFAULT '[]',
                    status VARCHAR(20) DEFAULT 'active',
                    secret_hash VARCHAR(64) NOT NULL,
                    secret_prefix VARCHAR(12) NOT NULL,
                    last_delivery_at TIMESTAMPTZ,
                    created_at TIMESTAMPTZ DEFAULT NOW()
                )
            """))
            await conn.execute(text("""
                CREATE TABLE IF NOT EXISTS webhook_deliveries (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    endpoint_id UUID NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
                    event VARCHAR(50) NOT NULL,
                    status VARCHAR(20) NOT NULL,
                    status_code INT,
                    latency_ms INT,
                    payload_preview TEXT,
                    received_at TIMESTAMPTZ DEFAULT NOW()
                )
            """))
            await conn.execute(text("""
                CREATE UNIQUE INDEX IF NOT EXISTS webhook_endpoints_user_inbound
                ON webhook_endpoints (user_id) WHERE kind = 'inbound'
            """))
            await conn.execute(text("""
                CREATE TABLE IF NOT EXISTS strategy_subscriptions (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    strategy_id UUID NOT NULL REFERENCES strategies(id) ON DELETE CASCADE,
                    created_at TIMESTAMPTZ DEFAULT NOW(),
                    UNIQUE (user_id, strategy_id)
                )
            """))
    except Exception:
        pass
    await live_market_stream.start()
    yield
    await live_market_stream.stop()


app = FastAPI(
    title=settings.app_name,
    description="AI-Powered Forex Trading Bot & Signal Generator Platform",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(
        filter(
            None,
            [
                settings.app_url,
                "http://localhost:3000",
                f"https://{os.getenv('VERCEL_URL')}" if os.getenv("VERCEL_URL") else None,
                "https://forexflow-mu.vercel.app",
            ],
        )
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Vercel strips routePrefix (/api/v1) before requests reach FastAPI.
API_PREFIX = "" if os.getenv("VERCEL") else "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(signals.router, prefix=API_PREFIX)
app.include_router(trades.router, prefix=API_PREFIX)
app.include_router(backtest.router, prefix=API_PREFIX)
app.include_router(market.router, prefix=API_PREFIX)
app.include_router(market.public_router, prefix=API_PREFIX)
app.include_router(notifications.router, prefix=API_PREFIX)
app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(billing.router, prefix=API_PREFIX)
app.include_router(webhooks.router, prefix=API_PREFIX)
app.include_router(vault.router, prefix=API_PREFIX)
app.include_router(journal.router, prefix=API_PREFIX)
app.include_router(calendar.router, prefix=API_PREFIX)
app.include_router(marketplace.router, prefix=API_PREFIX)


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "trigga-fx-api", "version": "1.0.0"}
