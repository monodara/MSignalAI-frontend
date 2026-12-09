// frontend/src/utils/watchlist.ts
import { ForecastResult, Quote, SignalStatsResult } from '../types';
import { isSignificant } from './outlook';

export interface OutlookSummary {
  /** Half-width of the 80% range at the horizon, in percent of the last close, e.g. 6.1 for ±6.1%. */
  range80Pct: number | null;
  activeSignals: { label: string; significant: boolean }[];
}

export const summarizeOutlook = (forecast?: ForecastResult | null, stats?: SignalStatsResult | null): OutlookSummary => {
  let range80Pct: number | null = null;
  const last = forecast?.status === 'success' ? forecast.bands?.[forecast.bands.length - 1] : undefined;
  if (last && forecast?.last_close) {
    range80Pct = ((last.p90 - last.p10) / 2 / forecast.last_close) * 100;
  }
  const activeSignals =
    stats?.status === 'success'
      ? (stats.signals ?? [])
          .filter((row) => row.active)
          .map((row) => ({ label: row.label, significant: isSignificant(row.q_value ?? row.p_value) }))
      : [];
  return { range80Pct, activeSignals };
};

export type WatchlistSort = 'custom' | 'change' | 'range' | 'signals';

/**
 * Orders the watchlist. Symbols whose value for the chosen column is not loaded yet keep their
 * relative order at the end.
 */
export const sortWatchlist = (
  symbols: string[],
  sort: WatchlistSort,
  quotes: Record<string, Quote | undefined>,
  outlooks: Record<string, OutlookSummary | undefined>
): string[] => {
  if (sort === 'custom') return symbols;
  const value = (symbol: string): number | null => {
    switch (sort) {
      case 'change':
        return quotes[symbol]?.change_percent ?? null;
      case 'range':
        return outlooks[symbol]?.range80Pct ?? null;
      case 'signals':
        return outlooks[symbol] ? outlooks[symbol]!.activeSignals.length : null;
      default:
        return null;
    }
  };
  return symbols
    .map((symbol, index) => ({ symbol, index, v: value(symbol) }))
    .sort((a, b) => {
      if (a.v === null && b.v === null) return a.index - b.index;
      if (a.v === null) return 1;
      if (b.v === null) return -1;
      return b.v - a.v || a.index - b.index; // largest first
    })
    .map((item) => item.symbol);
};

/** Runs `task` for every item with at most `concurrency` running at once. */
export const runWithConcurrency = async <T>(
  items: T[],
  concurrency: number,
  task: (item: T) => Promise<void>,
  isCancelled: () => boolean = () => false
): Promise<void> => {
  const queue = [...items];
  const worker = async () => {
    while (!isCancelled() && queue.length > 0) {
      await task(queue.shift() as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
};
