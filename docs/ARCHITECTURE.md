# ForexFlow Architecture

## System Overview

ForexFlow is a modular, microservices-based SaaS platform for AI-powered forex trading. The architecture prioritizes low-latency signal generation, horizontal scalability, and clean separation of concerns.

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                │
│  Next.js Dashboard (Web)  │  Mobile App  │  Telegram/WhatsApp Bot  │
└──────────────┬──────────────────────────┬───────────────────────────┘
               │ HTTPS                    │ WebSocket
┌──────────────▼──────────────────────────▼───────────────────────────┐
│                         API GATEWAY LAYER                             │
│  FastAPI (REST)           │  Node.js WS Gateway (Live Ticks)          │
└──────────────┬──────────────────────────┬───────────────────────────┘
               │                            │
┌──────────────▼────────────────────────────▼───────────────────────────┐
│                         SERVICE LAYER                                 │
│  ┌─────────────┐ ┌──────────────┐ ┌────────────┐ ┌─────────────────┐ │
│  │ Market Data │ │ AI Signal    │ │ Trading    │ │ Backtesting     │ │
│  │ Engine      │ │ Engine       │ │ Engine     │ │ Engine          │ │
│  └─────────────┘ └──────────────┘ └────────────┘ └─────────────────┘ │
│  ┌─────────────┐ ┌──────────────┐ ┌────────────┐ ┌─────────────────┐ │
│  │ Risk Mgmt   │ │ Notification │ │ ML Engine  │ │ Billing/Stripe  │ │
│  │ Engine      │ │ Service      │ │ (Training) │ │ Service           │ │
│  └─────────────┘ └──────────────┘ └────────────┘ └─────────────────┘ │
└──────────────┬──────────────────────────┬───────────────────────────┘
               │                            │
┌──────────────▼────────────────────────────▼───────────────────────────┐
│                         DATA LAYER                                    │
│  PostgreSQL (Primary)     │  Redis (Cache/PubSub)  │  S3 (Models)    │
└─────────────────────────────────────────────────────────────────────┘
               │
┌──────────────▼────────────────────────────────────────────────────────┐
│                         EXTERNAL INTEGRATIONS                         │
│  OANDA │ MT5 │ Alpha Vantage │ Binance │ TradingView │ Stripe        │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Market Data Engine (`services/api/app/services/market_data/`)

- **Adapter pattern** for multiple providers (OANDA, Alpha Vantage, MT5, Binance)
- Fetches OHLC candles, tick data, spread, volume
- Synthetic data fallback for demo/dev environments
- Supports timeframes: 1m, 5m, 15m, 1h, 4h, 1d
- Publishes ticks to Redis for WebSocket distribution

### 2. AI Signal Engine (`services/api/app/services/ai/`)

Multi-factor scoring system with weighted components:

| Factor | Weight | Source |
|--------|--------|--------|
| Trend | 25% | SMA 20/50/200 alignment |
| Momentum | 20% | RSI (14) |
| MACD | 15% | MACD histogram crossover |
| Bollinger | 10% | Price vs bands |
| Patterns | 10% | Candlestick formations |
| ML Ensemble | 20% | XGBoost + Random Forest |

**Output:** BUY/SELL/HOLD with confidence score, TP/SL levels, rationale text.

**Filters:** Confidence threshold, high-volatility guard, overbought/oversold fake breakout detection.

### 3. ML Module (`services/ml-engine/`)

- **Models:** LSTM, XGBoost, Random Forest, Transformer (planned)
- **Features:** RSI, MACD, ATR%, SMA distances, volatility, returns
- **Labels:** 3-class (SELL/HOLD/BUY) based on 5-bar forward returns
- **Feedback loop:** Trade outcomes stored in `ml_feedback` table for retraining
- **Training:** Batch pipeline via `trainer.py`

### 4. Trading Engine (`services/api/app/services/trading/`)

- Paper / Demo / Live execution modes
- Smart order management with risk-validated position sizing
- Trailing stop-loss, partial closes, multi-account support
- Broker API integration layer (OANDA primary)

### 5. Risk Manager (`services/api/app/services/risk/`)

Safety rules enforced before every trade:
- Max daily drawdown %
- Risk per trade %
- Max open trades
- Spread protection
- Emergency shutdown toggle

### 6. Backtesting Engine (`services/api/app/services/backtest/`)

- Historical replay with bar-by-bar signal generation
- Metrics: win rate, profit factor, Sharpe ratio, max drawdown
- Equity curve generation for visualization
- Strategy comparison support

### 7. WebSocket Gateway (`apps/ws-gateway/`)

- JWT-authenticated WebSocket connections
- Redis pub/sub for market ticks, signals, trade updates
- Pair subscription filtering per client
- ~2s tick broadcast interval (configurable)

## Data Flow: Signal Generation

```
1. User requests signal for EUR/USD 1h
2. Market Data Engine fetches 250 candles
3. Indicator Engine computes RSI, MACD, BB, ATR, etc.
4. ML Predictor runs ensemble inference
5. Signal Engine combines scores → direction + confidence
6. Risk filters applied (volatility, overbought/oversold)
7. Signal persisted to PostgreSQL
8. Notification Service dispatches to configured channels
9. Redis pub/sub → WebSocket → Dashboard live update
```

## Security Architecture

| Layer | Implementation |
|-------|---------------|
| Authentication | JWT (access + refresh tokens) |
| Authorization | Role-based (user, trader, admin, superadmin) |
| API Keys | Hashed storage with prefix visibility |
| Broker Credentials | AES-encrypted BYTEA in PostgreSQL |
| Rate Limiting | SlowAPI per-IP limits |
| Audit Logs | All critical actions logged with IP/UA |
| Stripe | Webhook signature verification |

## Scalability Strategy

- **Horizontal:** Stateless API replicas behind load balancer
- **Caching:** Redis for market data, session tokens, pub/sub
- **Database:** Read replicas for analytics queries
- **ML Inference:** Separate GPU-enabled pods for model serving
- **WebSocket:** Sticky sessions or Redis adapter for multi-node WS

## Folder Structure

```
forexflow/
├── apps/
│   ├── web/                    # Next.js 16 dashboard
│   └── ws-gateway/             # Node.js WebSocket server
├── services/
│   ├── api/                    # Python FastAPI
│   │   └── app/
│   │       ├── api/v1/         # REST route handlers
│   │       ├── core/           # Config, auth, database
│   │       ├── models/         # ORM + Pydantic schemas
│   │       └── services/       # Business logic engines
│   └── ml-engine/              # Model training pipeline
├── packages/shared/            # Shared TypeScript types
├── database/                   # PostgreSQL schema
├── infrastructure/
│   ├── docker/                 # Docker Compose
│   └── kubernetes/             # K8s manifests
└── docs/                       # Documentation
```
