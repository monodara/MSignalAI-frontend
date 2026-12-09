# MSignalAI

![React](https://img.shields.io/badge/React_19-61DAFB?style=flat&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat&logo=google&logoColor=white)
![Cloud Run](https://img.shields.io/badge/Cloud_Run-4285F4?style=flat&logo=google-cloud&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=flat&logo=github&logoColor=white)

MSignalAI turns a stock's technical indicators, quarterly fundamentals and recent news into explicit,
rule-based signals, then asks Gemini to explain what they mean together. The analysis page shows the
signals the model was given next to its conclusions, so you can check its reasoning.

**Live demo: https://monodara.github.io/MSignalAI-frontend/**

This repository is the React frontend. The API lives in
[MSignalAI-backend](https://github.com/monodara/MSignalAI-backend).

> MSignalAI is a portfolio project. It uses end-of-day data from free API tiers, and nothing it shows
> is financial or investment advice.

## Screenshots

| AI analysis with the signals behind it | Chart with indicators |
| --- | --- |
| ![AI analysis page](docs/screenshots/ai_analysis.png) | ![Chart page](docs/screenshots/chart.png) |

| Home | AI chat |
| --- | --- |
| ![Home page](docs/screenshots/home.png) | ![AI chat](docs/screenshots/ai_chat.png) |

| News classified by AI | Watchlist |
| --- | --- |
| ![News page](docs/screenshots/news.png) | ![Watchlist](docs/screenshots/watchlist.png) |

More: [fundamentals page](docs/screenshots/fundamentals.png). The 5-day range is shown
[below](#5-day-range-and-signal-history).

## How it works

```mermaid
flowchart LR
    subgraph Providers
        TD[Twelve Data<br/>daily prices]
        FMP[Financial Modeling Prep<br/>quarterly statements]
        TV[Tavily<br/>news search]
    end

    subgraph Backend["FastAPI on Cloud Run"]
        IND[MACD · RSI · Bollinger Bands]
        FUND[Fundamental metrics]
        NEWS[News classification<br/>gemini-2.5-flash]
        RULES[Rule engine<br/>technical / fundamental / news state]
        OUT[5-day range backtest<br/>+ signal history stats]
        AI[AI analysis<br/>gemini-3-flash-preview]
        CHAT[Chat agent with tools<br/>LangChain + gemini-2.5-flash]
        CACHE[(Cache<br/>Redis or in-memory)]
    end

    UI[React app<br/>GitHub Pages]

    TD --> IND
    FMP --> FUND
    TV --> NEWS
    IND --> RULES
    FUND --> RULES
    NEWS --> RULES
    TD --> OUT
    OUT --> AI
    RULES --> AI
    RULES --> CHAT
    AI --> CHAT
    Backend <--> CACHE
    UI <-->|REST| Backend
```

1. **Signals first.** Indicators and financial ratios are computed in Python and mapped to readable
   states by fixed rules, for example "bearish crossover below zero", "oversold", "growth: strong".
   Only signals from the last few bars count as current.
2. **News is structured.** Recent articles are classified by Gemini into events with sentiment,
   impact, time horizon and risk flags. Articles that are not about the company are dropped.
3. **AI interprets the signals.** The analysis model receives only the rule-based state, not raw
   prices, and returns a bias, summaries and risk factors in a fixed JSON schema. The page shows the
   same state as signal cards.
4. **History, not prophecy.** A 5-day price range comes from whichever of three models (random walk,
   EWMA volatility, ARIMA) did best in a walk-forward backtest. Signal stats show what happened after
   past occurrences of each signal, compared with any random day. Every number comes with its sample
   size, and every event is dated on the first day it could have been known, so no future data leaks in.
5. **Chat uses tools.** The chat agent can look up tickers, fetch a stock's state and run the
   analysis. It is prompted to link the tickers it mentions to their chart pages.

## Features

- **Home:** index ETFs with daily change and a 30-day sparkline, popular stocks, AI entry points.
- **Chart:** candlesticks with MACD, RSI and Bollinger Bands, crossover and divergence markers,
  several intervals, and a price header with the daily change.
- **AI analysis:** overall bias, technical and fundamental summaries, risk factors, timeframe
  selector, and the signals the AI was given.
- **5-day range and signal history:** a range cone on the chart (50% and 80%), a backtest comparing
  random walk, EWMA volatility and ARIMA, and what the stock did after past occurrences of each
  signal versus any random day, with sample sizes and significance.
- **News:** sentiment summary, impact badges, filters and sorting, and a "why it matters" line per event.
- **Fundamentals:** state cards for profitability, growth, cash flow, balance sheet and valuation,
  grouped metrics with trends and status, and quarterly bar charts for revenue, EPS and free cash flow.
- **Watchlist:** saved in the browser. Compares stocks side by side: price and daily change, 30-day
  sparkline, width of the 5-day range, currently active signals (highlighted if historically
  significant) and the latest cached AI bias. Sortable by change, range width or active signals.
- **AI chat:** suggested questions, conversation kept across refreshes, clickable tickers.

## 5-day range and signal history

Two forward-looking views, built from about two years (500 bars) of daily prices. Both describe how
the stock has behaved and how reliable that description has been. Neither is a price target.

![5-day range cone on the chart](docs/screenshots/chart_range.png)

### Expected range (chart toggle "5-day range")

For each of the next 5 trading days the chart shows a 50% range (solid) and an 80% range (dashed),
starting at the last close. Three models produce ranges:

| Model | How it estimates the range |
| --- | --- |
| Random walk | Constant volatility from the last 250 daily returns |
| EWMA volatility | RiskMetrics exponentially weighted volatility (λ = 0.94), reacts to recent swings |
| ARIMA | ARIMA(p,1,q) on log prices, order picked by AIC; the benchmark |

**How the model is chosen.** Every model is backtested walk-forward: on each of about 245 past days
it only sees earlier prices, and its 5-day range is checked against the actual close 5 days later.
The models are compared on coverage (did the price land inside the 50% / 80% range?) and on the 80%
interval score, which penalizes both wide ranges and misses.

Each model also runs in a *calibrated* variant, whose range edges come from the model's own past
errors instead of the normal distribution (using only errors already known on each day). Calibration
fixes fat tails, but when volatility rises after a calm period it makes ranges too narrow. So the
backtest decides: the best of the six model/variant pairs draws the live range. For the stocks tested
so far the normal variant has usually won, and the page shows both so the trade-off is visible. ARIMA
is refitted on the latest 250 bars before drawing the live range, so it reflects current volatility.

**What the page reports.** The range, the full model comparison, and the coverage of the chosen
model, e.g. *"80% range held 73% of the time (~40 independent windows)"*. Consecutive 5-day windows
overlap, so only about 40 of the ~200 checks are independent.

### What happened after similar signals (analysis page)

For 15 signal types (MACD crossovers and zero crosses, MACD and RSI divergences, RSI overbought /
oversold, Bollinger squeezes, band walks and band breaks), the page shows how often the price rose
over the next 5 trading days after past occurrences, and the median and middle half of those returns.
Each row is compared with the same numbers for *any* day, the base rate, using a binomial test.

- **No look-ahead.** Each event is dated on the first day it could have been known. MACD divergences
  need 5 more bars to confirm the price extreme, so they count 5 bars later. RSI divergences are found
  by replaying the detector on the history as it stood each day.
- **Small samples are explicit.** Every row shows its number of occurrences. Signals with fewer than 8
  are not evaluated. With two years of data, "not significant" is the usual result, and the page
  says so.
- **Many tests at once.** Testing 15 signals means about one would look significant by chance at
  p < 0.05. P-values are therefore adjusted with Benjamini–Hochberg, and a difference only counts as
  significant if the adjusted q-value is below 0.05.
- **AI reading.** Both results are passed to the AI analysis, which adds a short outlook paragraph. It
  is instructed to quote sample sizes and significance and never to turn the numbers into a target or
  a recommendation.

### Why not price prediction (ARIMA / Prophet forecasts)?

A point forecast of the price over 5 days is close to "today's close" for almost every stock, and
Prophet's seasonal components need several years of data. Volatility, on the other hand, is fairly
predictable, so the project forecasts the **range** and uses ARIMA as a benchmark in the backtest
rather than as a price oracle.

## Tech stack

| Frontend (this repo) |[Backend](https://github.com/monodara/MSignalAI-backend) |
| --- | --- |
| React 19, TypeScript, React Router 7 | FastAPI, Pydantic, Python 3.11 |
| Lightweight Charts | pandas, NumPy, SciPy |
| Axios, React Markdown | Google Gemini (google-genai), LangChain, LangGraph |
| CSS Modules | Redis (optional), SQLite |
| Jest, GitHub Actions, GitHub Pages | pytest, ruff, Docker, Cloud Run, Cloud Build |

## Running locally

Requirements: Node.js 20 or later, and a running backend (see the
[backend README](https://github.com/monodara/MSignalAI-backend#readme)).

```bash
npm ci
npm start          # http://localhost:3000/MSignalAI-frontend
```

The API URL comes from `REACT_APP_API_BASE_URL` and defaults to `http://localhost:8000`.
`.env.production` points production builds at the Cloud Run service.

```bash
npm test -- --watchAll=false   # unit tests
npx tsc --noEmit               # type check
npm run build                  # production build
```

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: type check, unit tests, build, and
deploy to GitHub Pages. `index.html` is also published as `404.html`, because GitHub Pages has no
SPA fallback and deep links such as `/stock/NVDA` would otherwise return GitHub's 404 page.

## Project structure

```
src/
├── components/   # Reusable UI (header, charts, signal cards, outlook section, disclaimer, toast)
├── context/      # React context for market ETF data
├── hooks/        # Chart and data hooks (main chart, MACD, 5-day range cone, stock search)
├── pages/        # One component per route
├── services/     # api.ts: all backend calls, timeouts and cold-start retry
├── utils/        # Formatting, signal and outlook labels, local storage (with unit tests)
├── types.ts      # Shared TypeScript types
└── App.tsx       # Routes
```

## Known limitations

- Prices are end-of-day data from free API tiers, not real-time quotes.
- Free-tier rate limits can make a provider call fail during bursts of traffic.
- The watchlist and chat history are stored in the browser only.
- Chat memory on the server is in-process. The client sends recent history so a conversation
  survives a backend restart, but long conversations are trimmed.
- The 5-day ranges assume normally distributed returns. Stock returns have fatter tails, so an 80%
  range can hold less than 80% of the time; the backtest coverage shows by how much.
- Range dates skip weekends but not exchange holidays.
