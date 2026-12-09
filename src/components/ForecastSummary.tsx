// frontend/src/components/ForecastSummary.tsx
import React from 'react';
import { ForecastResult } from '../types';
import { formatDate, formatPrice } from '../utils/format';
import { formatShare, modelLabel, selectedVariantStats } from '../utils/outlook';
import styles from './ForecastSummary.module.css';

interface ForecastSummaryProps {
  forecast: ForecastResult | null;
  loading: boolean;
  error: string | null;
}

/** One-line summary of the 5-day range shown under the chart while the cone is visible. */
const ForecastSummary: React.FC<ForecastSummaryProps> = ({ forecast, loading, error }) => {
  if (loading) return <p className={styles.summary} role="status">Estimating the 5-day range and backtesting it...</p>;
  if (error) return <p className={`${styles.summary} ${styles.error}`}>{error}</p>;
  if (!forecast || forecast.status !== 'success' || !forecast.bands?.length || !forecast.model || !forecast.backtest) return null;

  const last = forecast.bands[forecast.bands.length - 1];
  const stats = selectedVariantStats(forecast);

  return (
    <p className={styles.summary}>
      <span className={styles.legend}>
        <i className={styles.dashed} aria-hidden="true" /> 80% <i className={styles.solid} aria-hidden="true" /> 50%
      </span>
      <strong>80% range by {formatDate(last.date)}: {formatPrice(last.p10)}–{formatPrice(last.p90)}</strong>
      {stats && (
        <span>
          · held {formatShare(stats.coverage_80)} of the time in backtest (~{forecast.backtest.independent_windows} independent windows)
        </span>
      )}
      <span>· {modelLabel(forecast)} model</span>
      <span className={styles.note}>A statistical range, not a price target. Dates skip weekends but not exchange holidays.</span>
    </p>
  );
};

export default ForecastSummary;
