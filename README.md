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

More: [fundamentals page](docs/screenshots/fundamentals.png).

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
4. **Chat uses tools.** The chat agent can look up tickers, fetch a stock's state and run the
   analysis. It is prompted to link the tickers it mentions to their chart pages.

## Features

- **Home:** index ETFs with daily change and a 30-day sparkline, popular stocks, AI entry points.
- **Chart:** candlesticks with MACD, RSI and Bollinger Bands, crossover and divergence markers,
  several intervals, and a price header with the daily change.
- **AI analysis:** overall bias, technical and fundamental summaries, risk factors, timeframe
  selector, and the signals the AI was given.
- **News:** sentiment summary, impact badges, filters and sorting, and a "why it matters" line per event.
- **Fundamentals:** profitability, growth, cash flow and balance sheet metrics with quarterly trends.
- **Watchlist:** saved in the browser, with prices, change and the latest cached AI bias.
- **AI chat:** suggested questions, conversation kept across refreshes, clickable tickers.

## Tech stack

| Frontend (this repo) | Backend |
| --- | --- |
| React 19, TypeScript, React Router 7 | FastAPI, Pydantic, Python 3.11 |
| Lightweight Charts | pandas, NumPy, SciPy |
| Axios, React Markdown | Google Gemini (google-genai), LangChain, LangGraph |
| CSS Modules | Redis (optional), SQLite |
| Jest, GitHub Actions, GitHub Pages | pytest, ruff, Docker, Cloud Run, Cloud Build |

## Engineering notes

- **Cost.** The backend runs on Cloud Run with `min-instances=0`, so it costs nothing when idle.
  The first request after an idle period waits for a cold start; the frontend warms the backend up
  on load, retries cold-start failures once and tells the user what is happening.
- **Free-tier quotas.** `gemini-3-flash-preview` allows only 20 free requests a day, so it is
  reserved for the analysis, which is cached for an hour. Everything else uses `gemini-2.5-flash`,
  and the analysis falls back to it when the daily quota is used up. The watchlist only reads cached
  analyses and never triggers a model call.
- **Fewer provider calls.** Concurrent requests for the same prices, news or stock state share a
  single computation, so the three indicators make one price request instead of three.
- **Resilience.** If Redis is unreachable the backend switches to an in-memory cache. Transient Gemini
  errors are retried with backoff; daily quota errors are not.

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
├── components/   # Reusable UI (header, charts, signal cards, disclaimer, toast)
├── context/      # React context for market ETF data
├── hooks/        # Chart and data hooks (main chart, MACD, stock search)
├── pages/        # One component per route
├── services/     # api.ts: all backend calls, timeouts and cold-start retry
├── utils/        # Formatting, signal labels, local storage (with unit tests)
├── types.ts      # Shared TypeScript types
└── App.tsx       # Routes
```

## Known limitations

- Prices are end-of-day data from free API tiers, not real-time quotes.
- Free-tier rate limits can make a provider call fail during bursts of traffic.
- The watchlist and chat history are stored in the browser only.
- Chat memory on the server is in-process. The client sends recent history so a conversation
  survives a backend restart, but long conversations are trimmed.
