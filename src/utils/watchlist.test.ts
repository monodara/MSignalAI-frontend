import { ForecastResult, SignalStatsResult } from '../types';
import { runWithConcurrency, sortWatchlist, summarizeOutlook } from './watchlist';

const forecast: ForecastResult = {
  symbol: 'X',
  status: 'success',
  horizon: 5,
  last_close: 100,
  bands: [{ date: '2026-12-15', median: 100, p10: 94, p25: 97, p75: 103, p90: 106 }],
};

const stats: SignalStatsResult = {
  symbol: 'X',
  status: 'success',
  horizon: 5,
  signals: [
    { key: 'a', label: 'A', group: 'MACD', active: true, last_seen: null, n: 10, p_value: 0.01, q_value: 0.2 },
    { key: 'b', label: 'B', group: 'RSI', active: true, last_seen: null, n: 12, p_value: 0.001, q_value: 0.01 },
    { key: 'c', label: 'C', group: 'RSI', active: false, last_seen: null, n: 12 },
  ],
};

describe('summarizeOutlook', () => {
  it('computes the 80% half-width and lists active signals by q-value significance', () => {
    expect(summarizeOutlook(forecast, stats)).toEqual({
      range80Pct: 6,
      activeSignals: [
        { label: 'A', significant: false },
        { label: 'B', significant: true },
      ],
    });
  });

  it('handles missing data', () => {
    expect(summarizeOutlook(null, { ...stats, status: 'insufficient_data' })).toEqual({ range80Pct: null, activeSignals: [] });
  });
});

describe('sortWatchlist', () => {
  const quotes = { A: { symbol: 'A', change_percent: 1 }, B: { symbol: 'B', change_percent: 3 }, C: undefined };
  const outlooks = {
    A: { range80Pct: 5, activeSignals: [] },
    B: { range80Pct: 2, activeSignals: [{ label: 'x', significant: false }] },
  };

  it('keeps the custom order', () => {
    expect(sortWatchlist(['C', 'A', 'B'], 'custom', quotes, outlooks)).toEqual(['C', 'A', 'B']);
  });

  it('sorts largest first with unloaded values last', () => {
    expect(sortWatchlist(['C', 'A', 'B'], 'change', quotes, outlooks)).toEqual(['B', 'A', 'C']);
    expect(sortWatchlist(['C', 'A', 'B'], 'range', quotes, outlooks)).toEqual(['A', 'B', 'C']);
    expect(sortWatchlist(['C', 'A', 'B'], 'signals', quotes, outlooks)).toEqual(['B', 'A', 'C']);
  });
});

describe('runWithConcurrency', () => {
  it('never runs more tasks than allowed at once', async () => {
    let running = 0;
    let peak = 0;
    const done: number[] = [];
    await runWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 5));
      done.push(n);
      running -= 1;
    });
    expect(peak).toBe(2);
    expect(done.sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
