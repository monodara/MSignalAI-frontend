// frontend/src/utils/outlook.ts
import { ForecastResult, RangeModel } from '../types';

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

/** Pass the q-value (the p-value adjusted for testing many signals at once). */
export const isSignificant = (qValue?: number | null): boolean =>
  qValue !== undefined && qValue !== null && qValue < 0.05;

/** Backtest numbers of the variant that draws the live range. */
export const selectedVariantStats = (forecast: ForecastResult) => {
  if (!forecast.model || !forecast.backtest) return undefined;
  return forecast.backtest.models[forecast.model]?.[forecast.variant ?? 'normal'];
};

export const modelLabel = (forecast: ForecastResult): string => {
  if (!forecast.model) return '';
  return `${MODEL_LABELS[forecast.model]}${forecast.variant === 'calibrated' ? ' (calibrated)' : ''}`;
};

/** Percent distance of a price from a reference, e.g. (94, 100) -> "−6.0%". */
export const formatPctFrom = (price: number, reference: number): string => {
  const pct = (price / reference - 1) * 100;
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${Math.abs(pct).toFixed(1)}%`;
};
