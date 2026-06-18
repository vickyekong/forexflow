-- Migration: Add stock trading support
-- Run after initial schema.sql

CREATE TYPE asset_class AS ENUM ('forex', 'stock');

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

ALTER TABLE signals ADD COLUMN IF NOT EXISTS asset_class asset_class DEFAULT 'forex';
ALTER TABLE signals ADD COLUMN IF NOT EXISTS stock_id UUID REFERENCES stock_symbols(id);
ALTER TABLE signals ALTER COLUMN pair_id DROP NOT NULL;

ALTER TABLE trades ADD COLUMN IF NOT EXISTS asset_class asset_class DEFAULT 'forex';
ALTER TABLE trades ADD COLUMN IF NOT EXISTS stock_id UUID REFERENCES stock_symbols(id);
ALTER TABLE trades ALTER COLUMN pair_id DROP NOT NULL;

ALTER TABLE backtest_runs ADD COLUMN IF NOT EXISTS asset_class asset_class DEFAULT 'forex';
ALTER TABLE backtest_runs ADD COLUMN IF NOT EXISTS stock_id UUID REFERENCES stock_symbols(id);
ALTER TABLE backtest_runs ALTER COLUMN pair_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_signals_stock ON signals (stock_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trades_stock ON trades (stock_id, status);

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
    ('SPY', 'SPDR S&P 500 ETF', 'NYSE', 'ETF')
ON CONFLICT (symbol) DO NOTHING;
