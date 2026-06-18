# ForexFlow API Reference

Base URL: `http://localhost:8000/api/v1`

Interactive docs: `http://localhost:8000/docs`

## Authentication

All endpoints except `/auth/register`, `/auth/login`, and `/billing/webhook` require a Bearer token.

```
Authorization: Bearer <access_token>
```

### POST /auth/register

Create a new account.

```json
{
  "email": "trader@example.com",
  "password": "securepass123",
  "full_name": "John Trader"
}
```

**Response:** `{ "access_token", "refresh_token", "token_type": "bearer" }`

### POST /auth/login

```json
{ "email": "trader@example.com", "password": "securepass123" }
```

### GET /auth/me

Returns current user profile.

---

## Signals

### POST /signals/generate

Generate an AI trading signal.

```json
{
  "symbol": "EUR/USD",
  "timeframe": "1h",
  "strategy_id": "uuid (optional)"
}
```

**Response:**
```json
{
  "id": "uuid",
  "symbol": "EUR/USD",
  "direction": "BUY",
  "confidence": 0.78,
  "entry_price": 1.0845,
  "stop_loss": 1.0820,
  "take_profit": 1.0890,
  "timeframe": "1h",
  "rationale": "Signal: BUY based on multi-factor analysis...",
  "indicators": { "rsi": 42.5, "macd": 0.00012, "trend": "bullish" },
  "created_at": "2026-06-17T12:00:00Z"
}
```

### GET /signals/

List recent signals. Query params: `limit` (default 20).

---

## Trades

### POST /trades/execute

Execute a trade from a signal.

```json
{
  "signal_id": "uuid",
  "mode": "paper",
  "lot_size": 0.1
}
```

Modes: `paper`, `demo`, `live`

### GET /trades/

List trades. Query params: `status_filter`, `limit`.

### POST /trades/{trade_id}/close

Close an open trade. Query param: `exit_price`.

---

## Backtesting

### POST /backtest/run

```json
{
  "symbol": "EUR/USD",
  "timeframe": "1h",
  "start_date": "2025-01-01T00:00:00Z",
  "end_date": "2026-01-01T00:00:00Z",
  "initial_balance": 10000,
  "strategy_config": {}
}
```

**Response:** Win rate, profit factor, Sharpe ratio, max drawdown, equity curve.

---

## Market Data

### GET /market/overview

Returns live bid/ask/spread/change for all monitored pairs.

### GET /market/candles/{symbol}

Query params: `timeframe` (default 1h), `count` (default 200).

### GET /market/tick/{symbol}

Latest bid/ask tick for a pair.

---

## Dashboard

### GET /dashboard/stats

Portfolio equity, win rate, open trades, signals today, daily drawdown.

### GET /dashboard/risk

Current risk profile settings.

### PATCH /dashboard/risk

Update risk settings (drawdown limit, risk per trade, max open trades, etc.).

---

## Billing

### POST /billing/checkout

Query param: `tier` (starter, pro, enterprise).

Returns Stripe Checkout Session URL.

### POST /billing/webhook

Stripe webhook endpoint (signature verified).

---

## Webhooks

### POST /webhooks/tradingview

Receive TradingView alerts.

Header: `X-Webhook-Secret`

```json
{
  "symbol": "EURUSD",
  "action": "buy",
  "price": 1.0850,
  "timeframe": "1h",
  "message": "Custom alert message"
}
```

---

## WebSocket Protocol

Connect: `ws://localhost:4000?token=<jwt>`

### Client → Server

```json
{ "type": "subscribe", "pairs": ["EUR/USD", "GBP/USD"] }
{ "type": "unsubscribe", "pairs": ["EUR/USD"] }
{ "type": "ping" }
```

### Server → Client

```json
{ "type": "tick", "data": { "symbol": "EUR/USD", "bid": 1.0845, "ask": 1.0847, "spread": 0.0002, "ts": 1718630400000 } }
{ "type": "signal", "data": { ... } }
{ "type": "trade", "data": { ... } }
{ "type": "pong", "ts": 1718630400000 }
```

---

## Error Responses

```json
{ "detail": "Error message" }
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Unauthorized |
| 403 | Forbidden / insufficient permissions |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 503 | Service unavailable |
