// frontend/src/utils/fundamentals.ts
import { MetricItem } from '../types';

/** Compact number, e.g. 43831000000 -> "43.8B", -1250000 -> "−1.25M". */
export const formatCompact = (value: number, prefix: string = ''): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [size, unit] of units) {
    if (abs >= size) {
      const scaled = abs / size;
      const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      return `${sign}${prefix}${scaled.toFixed(digits)}${unit}`;
    }
  }
  return `${sign}${prefix}${abs.toFixed(2)}`;
};

// Metrics whose value is an amount of money rather than a ratio.
const CURRENCY_METRICS = new Set(['Operating Cash Flow', 'Free Cash Flow', 'Latest FCF']);

/**
 * Display text for a metric value from the backend, which sends preformatted strings such as
 * "74.82%", "0.14" or "43,831,000,000". Large amounts are shortened.
 */
export const formatMetricValue = (item: MetricItem): string | null => {
  if (!item.value || item.value === 'N/A') return null;
  const numeric = Number(item.value.replace(/,/g, ''));
  if (!item.value.endsWith('%') && Number.isFinite(numeric) && Math.abs(numeric) >= 1e5) {
    return formatCompact(numeric, CURRENCY_METRICS.has(item.name) ? '$' : '');
  }
  return item.value;
};

export interface TrendDisplay {
  symbol: string;
  label: string;
  tone: 'up' | 'down' | 'flat' | 'caution';
}

/** Trend markers from the backend ("up", "increasing", "volatile", ...) as an arrow and a label. */
export const describeTrend = (trend?: string): TrendDisplay | null => {
  switch ((trend || '').toLowerCase()) {
    case 'up':
    case 'increasing':
      return { symbol: '▲', label: 'Rising', tone: 'up' };
    case 'down':
    case 'decreasing':
      return { symbol: '▼', label: 'Falling', tone: 'down' };
    case 'flat':
    case 'stable':
      return { symbol: '→', label: 'Stable', tone: 'flat' };
    case 'volatile':
      return { symbol: '↕', label: 'Volatile', tone: 'caution' };
    default:
      return null;
  }
};

/** Quarter label for a statement date, e.g. "2026-09-28" -> "Q3 '26". */
export const quarterLabel = (date: string): string => {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return `Q${Math.floor(d.getUTCMonth() / 3) + 1} '${String(d.getUTCFullYear()).slice(2)}`;
};

/** CSS class key for a fundamental state such as "LossMaking" -> "lossmaking". */
export const stateKey = (status: string): string => status.toLowerCase();
