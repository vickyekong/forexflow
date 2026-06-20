# Trigga FX UI Wireframes

## Design System

- **Theme:** Dark-first glassmorphism fintech aesthetic
- **Colors:** Zinc-950 background, Indigo-500 primary, Emerald/Red signal colors
- **Typography:** Geist Sans (UI), Geist Mono (prices/data)
- **Inspiration:** TradingView charts + Stripe cleanliness + Linear navigation

---

## Page Map

```
/                     Landing page (hero, features, pricing)
/login                Authentication
/onboarding           4-step setup wizard
/dashboard            Overview (stats, equity curve, signals)
/dashboard/signals    AI signal generation + history
/dashboard/trades     Trade table (open/closed)
/dashboard/backtest   Backtest runner + results
/dashboard/risk       Risk monitor + settings
/dashboard/journal    Trade journal entries
/dashboard/calendar   Economic calendar
/dashboard/analytics  Performance charts
/dashboard/marketplace Strategy marketplace
/dashboard/billing    Subscription management
/dashboard/settings   Profile + notifications
```

---

## Landing Page `/`

```
┌─────────────────────────────────────────────────────────────┐
│ [Logo Trigga FX]                    Sign In  [Get Started]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│         AI-Powered Forex Intelligence                       │
│                                                             │
│         Trade Smarter with AI Signals                       │
│         Professional-grade forex trading platform...        │
│                                                             │
│         [Start Free Trial]  [View Demo Dashboard]             │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ ⚡ AI     │  │ 🤖 Auto  │  │ 📊 Back  │  │ 🛡 Risk  │  │
│  │ Signals  │  │ Trading  │  │ testing  │  │ Mgmt     │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
├─────────────────────────────────────────────────────────────┤
│              Simple Pricing (3 tier cards)                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Dashboard Overview `/dashboard`

```
┌────────┬────────────────────────────────────────────────────┐
│        │ Dashboard                          🔔 [Avatar]     │
│ Side   ├────────────────────────────────────────────────────┤
│ bar    │ ┌─ Market Ticker ────────────────────────────────┐ │
│        │ │ EUR/USD 1.0845 +0.12% │ GBP/USD │ USD/JPY ... │ │
│ ◉ Over │ └────────────────────────────────────────────────┘ │
│ ○ Sig  │ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐       │
│ ○ Trad │ │Equity  │ │Win Rate│ │Open    │ │Signals │       │
│ ○ Back │ │$12,847 │ │ 68.0%  │ │Trades 3│ │Today 12│       │
│ ○ Risk │ └────────┘ └────────┘ └────────┘ └────────┘       │
│ ○ Jour │ ┌─ Equity Curve (area chart) ──┐ ┌─ Signals ──┐  │
│ ○ Cal  │ │                              │ │ BUY EUR/USD│  │
│ ○ Anly │ │    📈 growing line           │ │ SELL GBP   │  │
│ ○ Mkt  │ │                              │ │ BUY USD/JPY│  │
│ ○ Bill │ └──────────────────────────────┘ └────────────┘  │
│ ○ Set  │                                                    │
└────────┴────────────────────────────────────────────────────┘
```

---

## AI Signals `/dashboard/signals`

```
┌─────────────────────────────────────────────────────────────┐
│ Generate AI Signal                                          │
│ Pair: [EUR/USD ▾]  Timeframe: [1h ▾]  [⚡ Generate Signal]│
├─────────────────────────────────────────────────────────────┤
│ Signal History                                              │
│ ┌─────────────────────┐  ┌─────────────────────┐           │
│ │ EUR/USD  BUY  78%   │  │ GBP/USD  SELL  72%  │           │
│ │ Entry: 1.0845       │  │ Entry: 1.2650       │           │
│ │ SL: 1.0820 TP: 1.089│  │ SL: 1.2680 TP: 1.259│           │
│ │ Bullish trend, RSI..│  │ Bearish engulfing.. │           │
│ └─────────────────────┘  └─────────────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

---

## Risk Monitor `/dashboard/risk`

```
┌─────────────────────────────────────────────────────────────┐
│ Risk Monitor                          ● System Normal       │
├─────────────────────────────────────────────────────────────┤
│ Daily Drawdown    Risk/Trade     Open Trades   Spread      │
│ 1.2% / 5.0%      0.8% / 1.0%    3 / 5         1.5 / 3.0  │
│ [████░░░░░░]     [████████░░]   [██████░░░░]  [█████░░░░] │
├─────────────────────────────────────────────────────────────┤
│ Risk Settings                                               │
│ Max Drawdown: [5.0]  Risk/Trade: [1.0]  Max Trades: [5]   │
│ ┌─ Emergency Shutdown ────────────────── [Activate] ──────┐ │
│ └──────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## Onboarding `/onboarding` (4 steps)

```
Step 1: Welcome → Name input
Step 2: Experience → Beginner / Intermediate / Advanced
Step 3: Preferences → Pair selection + risk slider
Step 4: Connect → Paper trading (default) or broker API
```

---

## Mobile Responsive

- Sidebar collapses to icon-only at <1024px
- Market ticker scrolls horizontally
- Stat cards stack 2×2 on tablet, 1×4 on mobile
- Tables convert to card layout on mobile
