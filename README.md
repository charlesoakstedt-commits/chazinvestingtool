# chazinvesting — Private Research Terminal

A Bloomberg Terminal-style stock research app. Self-hosted, no subscription, no cloud. Powered by real market data and Claude Code for AI-driven analysis.

---

## What it does

**Stock Analyzer** (`/analyze/[ticker]`) — the core of the app. Enter any ticker and get:
- Live quote with extended-hours pricing, intraday range, and volume
- Interactive candlestick chart with SMA20/50/200 overlays and resolution switching
- Technicals panel: RSI, MACD, Bollinger Bands, support/resistance
- Fundamentals: P/E (TTM), Forward P/E, EPS, revenue, margins, debt/equity, FCF, beta, 52W range
- Analyst consensus (buy/hold/sell breakdown + trend), price targets (mean/median/high/low)
- Earnings history: last 8 quarters of EPS actual vs estimate, beat/miss chart, link to latest SEC filing or Yahoo Finance financials
- Insider transactions with transaction-code interpretation
- Company news with sentiment scoring — including Swedish Nasdaq Stockholm (`.ST`) stocks via Yahoo Finance RSS
- AI research report with bull/bear signals
- Claude Code prompt block — a ready-to-paste deep-analysis prompt that combines live data with company research

**Market Dashboard** (`/dashboard`) — index cards for major indices, sector performance heatmap, top movers (gainers and losers), live ticker tape across the top of every page.

**Earnings Calendar** (`/earnings`) — every company reporting in the next 14 days, grouped by date, with pre-/after-market indicators, EPS estimates and actuals, revenue figures, and direct links to each ticker's analyze page.

**News** (`/news`) — general market news feed with sentiment scores.

**Watchlist / Portfolio / Trades** — track positions, performance, and order history.

**Dark + Light mode** — toggle between dark forest-green terminal and light sage mode. Preference persists across sessions.

---

## Quick start

**Prerequisites:** Node.js 18+ and npm.

```bash
git clone <repo-url>
cd oak-capital
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On first run the app shows a **setup screen** — paste your Finnhub API key there. The app will not load without it. Once saved, the dashboard loads immediately.

---

## The one required thing: a Finnhub API key

Finnhub supplies fundamentals, analyst ratings, earnings history, insider transactions, news, the earnings calendar, and SEC filing links. **The free tier covers everything the app uses.**

1. Go to [https://finnhub.io](https://finnhub.io) and create a free account
2. Copy your API key from the dashboard
3. Paste it into the setup screen on first launch — or go to `/settings` any time

Quotes, charts, price targets, sector data, and top movers come from **Yahoo Finance** (no key required). The two sources work together automatically.

---

## Swedish stocks

The app fully supports Nasdaq Stockholm tickers with the `.ST` suffix — for example `ERIC-B.ST`, `VOLV-B.ST`, `INVE-B.ST`. Search works, quotes work, charts work, fundamentals work. News is sourced from Yahoo Finance's RSS feed since Finnhub doesn't cover Swedish companies. The earnings report link routes to Yahoo Finance financials rather than SEC filings.

---

## AI analysis with Claude Code

The app has no built-in AI API. Claude Code running in your terminal is the AI layer.

**Install Claude Code:**
```bash
npm install -g @anthropic-ai/claude-code
claude
```

**How it works:**
1. Open any stock's analyze page — the app writes `context/stock-TICKER.json` with all the fetched data
2. Copy the prompt from the "Deep Analysis — Claude Code Prompt" block at the bottom of the page
3. Paste it into your Claude Code terminal session
4. Claude reads the context file and delivers a full research report covering: company background, business model, goals and progress, competitive position, market summary, fundamentals, analyst view, earnings quality, bull/bear cases, key catalysts, technical levels, and a trade recommendation

---

## Optional: Robinhood trading integration

The app supports real-money trading via Robinhood's official Agentic Trading MCP. This is entirely optional — the research features work without it.

**This is real money. There is no paper/simulated mode.**

See [`SETUP.md`](./SETUP.md) for the full setup checklist. In short:
- Create a Robinhood Agentic account at [robinhood.com/agentic](https://robinhood.com/agentic)
- Add the MCP: `claude mcp add robinhood-trading --transport http https://agent.robinhood.com/mcp/trading`
- Configure trading mode in `/settings` (off by default — you must explicitly enable Confirm or Autopilot mode)

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Server Components) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Charts | Lightweight Charts (TradingView) |
| Database | SQLite + Drizzle ORM |
| Fonts | Cormorant Garamond, Geist Mono, Inter |
| Data — quotes/charts | Yahoo Finance (no key required) |
| Data — fundamentals/news | Finnhub (free API key required) |
| AI | Claude Code (runs in your terminal) |

---

## All routes

| Route | Description |
|---|---|
| `/` | Redirects to dashboard |
| `/dashboard` | Market overview: indices, sectors, movers |
| `/analyze/[ticker]` | Full stock research page |
| `/earnings` | 14-day earnings calendar |
| `/watchlist` | Saved positions and thesis notes |
| `/news` | Market news feed |
| `/portfolio` | Portfolio overview |
| `/trades` | Order history |
| `/settings` | API key, trading configuration |

---

## Security

**This app has no authentication.** It is designed to run on your local machine only. Never expose port 3000 to the internet — anyone who can reach it can access all data and, if trading is configured, move real money.

Secrets live in `.env.local` and `marketpulse.db` — both are gitignored. Never commit them.

---

## Disclaimer

**Not financial advice.** All data is for informational purposes only. Research signals are model-generated opinions, not investment recommendations. Consult a licensed financial advisor before making investment decisions.

**Real-money trading is entirely at your own risk.** The authors accept no liability for losses resulting from use of this software.
