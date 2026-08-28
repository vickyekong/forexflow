-- Trigga FX PostgreSQL Schema
-- Version: 1.0.0

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── ENUMS ──────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM ('user', 'trader', 'admin', 'superadmin');
CREATE TYPE subscription_tier AS ENUM ('free', 'starter', 'pro', 'enterprise');
CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'trialing');
CREATE TYPE signal_direction AS ENUM ('BUY', 'SELL', 'HOLD');
CREATE TYPE trade_status AS ENUM ('pending', 'open', 'closed', 'cancelled', 'rejected');
CREATE TYPE trade_mode AS ENUM ('paper', 'demo', 'live');
CREATE TYPE order_type AS ENUM ('market', 'limit', 'stop', 'stop_limit');
CREATE TYPE notification_channel AS ENUM ('telegram', 'whatsapp', 'email', 'push', 'webhook', 'web');
CREATE TYPE broker_provider AS ENUM ('oanda', 'mt5', 'binance', 'interactive_brokers', 'custom');
CREATE TYPE timeframe AS ENUM ('1m', '5m', '15m', '1h', '4h', '1d');
CREATE TYPE audit_action AS ENUM ('login', 'logout', 'trade_open', 'trade_close', 'signal_generate', 'settings_change', 'api_key_create', 'subscription_change');
CREATE TYPE asset_class AS ENUM ('forex', 'stock');

-- ─── USERS & AUTH ───────────────────────────────────────────────

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role user_role DEFAULT 'user',
    avatar_url TEXT,
    timezone VARCHAR(50) DEFAULT 'UTC',
    locale VARCHAR(10) DEFAULT 'en',
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    onboarding_completed BOOLEAN DEFAULT false,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    key_hash VARCHAR(255) NOT NULL,
    key_prefix VARCHAR(8) NOT NULL,
    permissions JSONB DEFAULT '[]',
    last_used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── SUBSCRIPTIONS & BILLING ────────────────────────────────────

CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    tier subscription_tier DEFAULT 'free',
    status subscription_status DEFAULT 'trialing',
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE billing_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    stripe_event_id VARCHAR(255) UNIQUE,
    event_type VARCHAR(100) NOT NULL,
    payload JSONB,
    processed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── BROKER ACCOUNTS ────────────────────────────────────────────

CREATE TABLE broker_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider broker_provider NOT NULL,
    account_id VARCHAR(255),
    label VARCHAR(100),
    credentials_encrypted BYTEA,
    is_demo BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    balance DECIMAL(18, 4) DEFAULT 0,
    equity DECIMAL(18, 4) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'USD',
    last_sync_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TRADING PAIRS & MARKET DATA ────────────────────────────────

CREATE TABLE currency_pairs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol VARCHAR(20) UNIQUE NOT NULL,
    base_currency VARCHAR(10) NOT NULL,
    quote_currency VARCHAR(10) NOT NULL,
    pip_size DECIMAL(10, 8) DEFAULT 0.0001,
    min_lot DECIMAL(10, 4) DEFAULT 0.01,
    max_lot DECIMAL(10, 4) DEFAULT 100,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE stock_symbols (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    exchange VARCHAR(20) DEFAULT 'NASDAQ',
    sector VARCHAR(100),
    tick_size DECIMAL(10, 4) DEFAULT 0.01,
    min_quantity INT DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ohlc_candles (
    id BIGSERIAL PRIMARY KEY,
    pair_id UUID NOT NULL REFERENCES currency_pairs(id),
    timeframe timeframe NOT NULL,
    open_time TIMESTAMPTZ NOT NULL,
    open DECIMAL(18, 8) NOT NULL,
    high DECIMAL(18, 8) NOT NULL,
    low DECIMAL(18, 8) NOT NULL,
    close DECIMAL(18, 8) NOT NULL,
    volume DECIMAL(18, 4) DEFAULT 0,
    spread DECIMAL(10, 6),
    UNIQUE (pair_id, timeframe, open_time)
);

CREATE INDEX idx_ohlc_pair_tf_time ON ohlc_candles (pair_id, timeframe, open_time DESC);

CREATE TABLE tick_data (
    id BIGSERIAL PRIMARY KEY,
    pair_id UUID NOT NULL REFERENCES currency_pairs(id),
    bid DECIMAL(18, 8) NOT NULL,
    ask DECIMAL(18, 8) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_tick_pair_time ON tick_data (pair_id, timestamp DESC);

CREATE TABLE economic_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_name VARCHAR(255) NOT NULL,
    currency VARCHAR(10),
    impact VARCHAR(20),
    forecast VARCHAR(50),
    previous VARCHAR(50),
    actual VARCHAR(50),
    event_time TIMESTAMPTZ NOT NULL,
    source VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_economic_events_time ON economic_events (event_time);

-- ─── STRATEGIES ─────────────────────────────────────────────────

CREATE TABLE strategies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    config JSONB NOT NULL DEFAULT '{}',
    indicators JSONB DEFAULT '[]',
    is_public BOOLEAN DEFAULT false,
    is_marketplace BOOLEAN DEFAULT false,
    price DECIMAL(10, 2) DEFAULT 0,
    rating DECIMAL(3, 2) DEFAULT 0,
    total_subscribers INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE strategy_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    strategy_id UUID NOT NULL REFERENCES strategies(id) ON DELETE CASCADE,
    is_copy_trading BOOLEAN DEFAULT false,
    allocation_pct DECIMAL(5, 2) DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, strategy_id)
);

-- ─── AI SIGNALS ─────────────────────────────────────────────────

CREATE TABLE signals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    strategy_id UUID REFERENCES strategies(id) ON DELETE SET NULL,
    asset_class asset_class DEFAULT 'forex',
    pair_id UUID REFERENCES currency_pairs(id),
    stock_id UUID REFERENCES stock_symbols(id),
    direction signal_direction NOT NULL,
    confidence DECIMAL(5, 4) NOT NULL,
    entry_price DECIMAL(18, 8),
    stop_loss DECIMAL(18, 8),
    take_profit DECIMAL(18, 8),
    take_profit_2 DECIMAL(18, 8),
    timeframe timeframe NOT NULL,
    rationale TEXT,
    indicators_snapshot JSONB,
    ml_model_version VARCHAR(50),
    is_filtered BOOLEAN DEFAULT false,
    filter_reason TEXT,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_signals_pair_time ON signals (pair_id, created_at DESC);
CREATE INDEX idx_signals_user ON signals (user_id, created_at DESC);

-- ─── TRADES ─────────────────────────────────────────────────────

CREATE TABLE trades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    broker_account_id UUID REFERENCES broker_accounts(id),
    signal_id UUID REFERENCES signals(id),
    strategy_id UUID REFERENCES strategies(id),
    asset_class asset_class DEFAULT 'forex',
    pair_id UUID REFERENCES currency_pairs(id),
    stock_id UUID REFERENCES stock_symbols(id),
    direction signal_direction NOT NULL,
    mode trade_mode DEFAULT 'paper',
    status trade_status DEFAULT 'pending',
    order_type order_type DEFAULT 'market',
    entry_price DECIMAL(18, 8),
    exit_price DECIMAL(18, 8),
    stop_loss DECIMAL(18, 8),
    take_profit DECIMAL(18, 8),
    lot_size DECIMAL(10, 4) NOT NULL,
    pnl DECIMAL(18, 4),
    pnl_pips DECIMAL(10, 2),
    commission DECIMAL(10, 4) DEFAULT 0,
    slippage DECIMAL(10, 6),
    spread_at_entry DECIMAL(10, 6),
    broker_order_id VARCHAR(255),
    opened_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    close_reason VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trades_user_status ON trades (user_id, status);
CREATE INDEX idx_trades_opened ON trades (opened_at DESC);

-- ─── BACKTESTING ────────────────────────────────────────────────

CREATE TABLE backtest_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    strategy_id UUID REFERENCES strategies(id),
    asset_class asset_class DEFAULT 'forex',
    pair_id UUID REFERENCES currency_pairs(id),
    stock_id UUID REFERENCES stock_symbols(id),
    timeframe timeframe NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    initial_balance DECIMAL(18, 4) DEFAULT 10000,
    final_balance DECIMAL(18, 4),
    total_trades INT,
    winning_trades INT,
    losing_trades INT,
    win_rate DECIMAL(5, 4),
    profit_factor DECIMAL(10, 4),
    sharpe_ratio DECIMAL(10, 4),
    max_drawdown_pct DECIMAL(10, 4),
    equity_curve JSONB,
    trade_log JSONB,
    config JSONB,
    status VARCHAR(20) DEFAULT 'pending',
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── RISK MANAGEMENT ────────────────────────────────────────────

CREATE TABLE risk_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    max_daily_drawdown_pct DECIMAL(5, 2) DEFAULT 5.0,
    max_risk_per_trade_pct DECIMAL(5, 2) DEFAULT 1.0,
    max_open_trades INT DEFAULT 5,
    max_spread_pips DECIMAL(5, 2) DEFAULT 3.0,
    max_slippage_pips DECIMAL(5, 2) DEFAULT 2.0,
    use_trailing_stop BOOLEAN DEFAULT true,
    trailing_stop_pips DECIMAL(5, 2) DEFAULT 20,
    emergency_shutdown BOOLEAN DEFAULT false,
    allowed_pairs JSONB DEFAULT '[]',
    blocked_hours JSONB DEFAULT '[]',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── NOTIFICATIONS ──────────────────────────────────────────────

CREATE TABLE notification_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channels JSONB DEFAULT '["web"]',
    telegram_chat_id VARCHAR(100),
    whatsapp_number VARCHAR(20),
    email_enabled BOOLEAN DEFAULT true,
    push_enabled BOOLEAN DEFAULT true,
    signal_alerts BOOLEAN DEFAULT true,
    trade_alerts BOOLEAN DEFAULT true,
    risk_alerts BOOLEAN DEFAULT true,
    market_commentary BOOLEAN DEFAULT false,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel notification_channel NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT,
    payload JSONB,
    is_read BOOLEAN DEFAULT false,
    sent_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications (user_id, sent_at DESC);

-- ─── ML MODELS ──────────────────────────────────────────────────

CREATE TABLE ml_models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    model_type VARCHAR(50) NOT NULL,
    version VARCHAR(20) NOT NULL,
    pair_id UUID REFERENCES currency_pairs(id),
    timeframe timeframe,
    metrics JSONB,
    file_path TEXT,
    is_active BOOLEAN DEFAULT false,
    trained_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ml_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    signal_id UUID REFERENCES signals(id),
    trade_id UUID REFERENCES trades(id),
    model_id UUID REFERENCES ml_models(id),
    predicted_direction signal_direction,
    actual_outcome VARCHAR(20),
    pnl DECIMAL(18, 4),
    feedback_score DECIMAL(5, 4),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── WEBHOOKS ───────────────────────────────────────────────────

CREATE TABLE webhook_endpoints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
);

CREATE UNIQUE INDEX webhook_endpoints_user_inbound
    ON webhook_endpoints (user_id) WHERE kind = 'inbound';

CREATE TABLE webhook_deliveries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    endpoint_id UUID NOT NULL REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
    event VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL,
    status_code INT,
    latency_ms INT,
    payload_preview TEXT,
    received_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TRADE JOURNAL ──────────────────────────────────────────────

CREATE TABLE journal_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    trade_id UUID REFERENCES trades(id),
    title VARCHAR(255),
    content TEXT,
    mood VARCHAR(50),
    tags JSONB DEFAULT '[]',
    screenshots JSONB DEFAULT '[]',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── AUDIT LOGS ─────────────────────────────────────────────────

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action audit_action NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    ip_address INET,
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_user_time ON audit_logs (user_id, created_at DESC);

-- ─── SEED DATA ──────────────────────────────────────────────────

INSERT INTO currency_pairs (symbol, base_currency, quote_currency, pip_size) VALUES
    ('EUR/USD', 'EUR', 'USD', 0.0001),
    ('GBP/USD', 'GBP', 'USD', 0.0001),
    ('USD/JPY', 'USD', 'JPY', 0.01),
    ('USD/CHF', 'USD', 'CHF', 0.0001),
    ('AUD/USD', 'AUD', 'USD', 0.0001),
    ('USD/CAD', 'USD', 'CAD', 0.0001),
    ('NZD/USD', 'NZD', 'USD', 0.0001),
    ('EUR/GBP', 'EUR', 'GBP', 0.0001),
    ('EUR/JPY', 'EUR', 'JPY', 0.01),
    ('GBP/JPY', 'GBP', 'JPY', 0.01);

INSERT INTO stock_symbols (symbol, name, exchange, sector) VALUES
    ('AAPL', 'Apple Inc.', 'NASDAQ', 'Technology'),
    ('MSFT', 'Microsoft Corporation', 'NASDAQ', 'Technology'),
    ('GOOGL', 'Alphabet Inc.', 'NASDAQ', 'Technology'),
    ('AMZN', 'Amazon.com Inc.', 'NASDAQ', 'Consumer Cyclical'),
    ('TSLA', 'Tesla Inc.', 'NASDAQ', 'Consumer Cyclical'),
    ('NVDA', 'NVIDIA Corporation', 'NASDAQ', 'Technology'),
    ('META', 'Meta Platforms Inc.', 'NASDAQ', 'Technology'),
    ('JPM', 'JPMorgan Chase & Co.', 'NYSE', 'Financial'),
    ('V', 'Visa Inc.', 'NYSE', 'Financial'),
    ('SPY', 'SPDR S&P 500 ETF', 'NYSE', 'ETF');

-- ─── UPDATED_AT TRIGGER ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER broker_accounts_updated_at BEFORE UPDATE ON broker_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER strategies_updated_at BEFORE UPDATE ON strategies FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trades_updated_at BEFORE UPDATE ON trades FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER journal_entries_updated_at BEFORE UPDATE ON journal_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at();
