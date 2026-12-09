// frontend/src/components/OutlookSection.tsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchForecast, fetchSignalStats } from '../services/api';
import { ForecastResult, RangeModel, RangeVariant, SignalStatRow, SignalStatsResult } from '../types';
import { formatDate, formatPrice } from '../utils/format';
import { MODEL_LABELS, formatLogReturn, formatPctFrom, formatShare, isSignificant } from '../utils/outlook';
import styles from './OutlookSection.module.css';

interface OutlookSectionProps {
  symbol: string;
  reloadKey: number;
}

type Loadable<T> = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: T };

const MODEL_ORDER: RangeModel[] = ['ewma', 'random_walk', 'arima'];
const VARIANTS: { key: RangeVariant; label: string }[] = [
  { key: 'normal', label: 'Normal' },
  { key: 'calibrated', label: 'Calibrated' },
];

const SignalTable: React.FC<{ rows: SignalStatRow[]; base: SignalStatsResult['base'] }> = ({ rows, base }) => (
  <div className={styles.tableWrap}>
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">Signal</th>
          <th scope="col">Occurrences</th>
          <th scope="col">Rose after 5 days</th>
          <th scope="col">Median 5-day return</th>
          <th scope="col">Middle half of outcomes</th>
          <th scope="col">vs. base rate</th>
        </tr>
      </thead>
      <tbody>
        {base && (
          <tr className={styles.baseRow}>
            <th scope="row">Any day (base rate)</th>
            <td>{base.n}</td>
            <td>{formatShare(base.up_share)}</td>
            <td>{formatLogReturn(base.median)}</td>
            <td>{formatLogReturn(base.p25)} to {formatLogReturn(base.p75)}</td>
            <td>—</td>
          </tr>
        )}
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row">
              {row.label}
              {row.active && <span className={styles.activeBadge}>active</span>}
            </th>
            <td>{row.n}</td>
            {row.too_few ? (
              <td colSpan={4} className={styles.muted}>Too few occurrences to say anything</td>
            ) : (
              <>
                <td>{formatShare(row.up_share)}</td>
                <td>{formatLogReturn(row.median)}</td>
                <td>{formatLogReturn(row.p25)} to {formatLogReturn(row.p75)}</td>
                <td className={isSignificant(row.q_value ?? row.p_value) ? styles.significant : styles.muted}>
                  {isSignificant(row.q_value ?? row.p_value) ? 'Different' : 'Not significant'}
                  <span className={styles.pValue}>
                    {row.q_value !== undefined ? `q = ${row.q_value.toFixed(2)} (p = ${row.p_value?.toFixed(2)})` : `p = ${row.p_value?.toFixed(2)}`}
                  </span>
                </td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const OutlookSection: React.FC<OutlookSectionProps> = ({ symbol, reloadKey }) => {
  const [forecast, setForecast] = useState<Loadable<ForecastResult>>({ status: 'loading' });
  const [stats, setStats] = useState<Loadable<SignalStatsResult>>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setForecast({ status: 'loading' });
    setStats({ status: 'loading' });
    fetchForecast(symbol)
      .then((data) => !cancelled && setForecast({ status: 'ok', data }))
      .catch(() => !cancelled && setForecast({ status: 'error' }));
    fetchSignalStats(symbol)
      .then((data) => !cancelled && setStats({ status: 'ok', data }))
      .catch(() => !cancelled && setStats({ status: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [symbol, reloadKey]);

  const f = forecast.status === 'ok' && forecast.data.status === 'success' ? forecast.data : null;
  const s = stats.status === 'ok' && stats.data.status === 'success' ? stats.data : null;
  const activeRows = s?.signals?.filter((row) => row.active) ?? [];
  const otherRows = s?.signals?.filter((row) => !row.active) ?? [];
  const lastBand = f?.bands?.[f.bands.length - 1];

  return (
    <div className={styles.outlook}>
      <p className={styles.intro}>
        Statistics from about two years of daily prices. They describe how this stock has behaved, and
        they are not predictions of where it will go.
      </p>

      {/* Expected range */}
      <h4>Expected range</h4>
      {forecast.status === 'loading' && <p className={styles.muted} role="status">Backtesting the range models...</p>}
      {forecast.status === 'error' && <p className={styles.muted}>The range could not be loaded.</p>}
      {forecast.status === 'ok' && !f && <p className={styles.muted}>Not enough daily history to estimate a range.</p>}
      {f && lastBand && f.last_close !== undefined && f.model && f.backtest && (
        <>
          <p className={styles.rangeLine}>
            By <strong>{formatDate(lastBand.date)}</strong> (5 trading days), the 80% range is{' '}
            <strong>{formatPrice(lastBand.p10)}–{formatPrice(lastBand.p90)}</strong>{' '}
            ({formatPctFrom(lastBand.p10, f.last_close)} to {formatPctFrom(lastBand.p90, f.last_close)}) and the 50% range is{' '}
            <strong>{formatPrice(lastBand.p25)}–{formatPrice(lastBand.p75)}</strong>, from a last close of{' '}
            {formatPrice(f.last_close)}.{' '}
            <Link to={`/stock/${symbol}`}>See it on the chart</Link>.
          </p>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption>
                Walk-forward backtest over {f.backtest.origins} days (about {f.backtest.independent_windows} independent
                5-day windows). Each model is scored with normal ranges and with ranges calibrated on its own past
                errors, using only errors already known on each day. A good range holds close to 50% and 80% of the
                time while staying narrow; the interval score combines both, lower is better. The best of the six is used.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col">Ranges</th>
                  <th scope="col">50% range held</th>
                  <th scope="col">80% range held</th>
                  <th scope="col">Avg. 80% width</th>
                  <th scope="col">Interval score</th>
                </tr>
              </thead>
              <tbody>
                {MODEL_ORDER.filter((m) => f.backtest!.models[m]).flatMap((m) => {
                  const model = f.backtest!.models[m]!;
                  return VARIANTS.map(({ key, label }, i) => {
                    const row = model[key];
                    const used = m === f.model && key === (f.variant ?? 'normal');
                    return (
                      <tr key={`${m}-${key}`} className={used ? styles.selectedRow : undefined}>
                        {i === 0 && (
                          <th scope="rowgroup" rowSpan={VARIANTS.length}>
                            {MODEL_LABELS[m]}
                            {m === 'arima' && model.order && <span className={styles.muted}> ({model.order.join(',')})</span>}
                          </th>
                        )}
                        <td>
                          {label}
                          {used && <span className={styles.activeBadge}>used</span>}
                        </td>
                        <td>{formatShare(row.coverage_50)}</td>
                        <td>{formatShare(row.coverage_80)}</td>
                        <td>±{(row.width_80_pct / 2).toFixed(1)}%</td>
                        <td>{row.interval_score.toFixed(2)}</td>
                      </tr>
                    );
                  });
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Signal history */}
      <h4>What happened after similar signals</h4>
      {stats.status === 'loading' && <p className={styles.muted} role="status">Replaying past signals...</p>}
      {stats.status === 'error' && <p className={styles.muted}>The signal history could not be loaded.</p>}
      {stats.status === 'ok' && !s && <p className={styles.muted}>Not enough daily history for signal statistics.</p>}
      {s && (
        <>
          {activeRows.length > 0 ? (
            <SignalTable rows={activeRows} base={s.base} />
          ) : (
            <p className={styles.muted}>None of the tracked signals fired in the last few days.</p>
          )}
          <details className={styles.details}>
            <summary>All {s.signals?.length} signals</summary>
            <SignalTable rows={otherRows} base={s.base} />
          </details>
          <p className={styles.note}>
            Each signal is counted on the first day it could have been known. Signals with fewer than{' '}
            {s.min_occurrences} occurrences are not evaluated. “Not significant” means the share of rises is
            not reliably different from any random day (binomial test). Because {s.signals?.length} signals are
            tested at once, p-values are adjusted with Benjamini–Hochberg; a difference counts only if the
            adjusted q-value is below 0.05. With samples this small, “not significant” is the usual result.
          </p>
        </>
      )}
    </div>
  );
};

export default OutlookSection;
