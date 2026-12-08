// frontend/src/utils/outlook.ts
import { RangeModel } from '../types';

export const MODEL_LABELS: Record<RangeModel, string> = {
  random_walk: 'Random walk',
  ewma: 'EWMA volatility',
  arima: 'ARIMA',
};

/** Log return to a signed percentage, e.g. 0.0189 -> "+1.91%". */
export const formatLogReturn = (logReturn?: number | null): string => {
  if (logReturn === undefined || logReturn === null || Number.isNaN(logReturn)) return '—';
  const pct = (Math.exp(logReturn) - 1) * 100;
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${Math.abs(pct).toFixed(2)}%`;
};

/** Share (0..1) to a whole percentage, e.g. 0.634 -> "63%". */
export const formatShare = (share?: number | null): string => {
  if (share === undefined || share === null || Number.isNaN(share)) return '—';
  return `${Math.round(share * 100)}%`;
};

export const isSignificant = (pValue?: number | null): boolean =>
  pValue !== undefined && pValue !== null && pValue < 0.05;

/** Percent distance of a price from a reference, e.g. (94, 100) -> "−6.0%". */
export const formatPctFrom = (price: number, reference: number): string => {
  const pct = (price / reference - 1) * 100;
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${Math.abs(pct).toFixed(1)}%`;
};
