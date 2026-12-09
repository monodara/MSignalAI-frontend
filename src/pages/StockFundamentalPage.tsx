// frontend/src/pages/StockFundamentalPage.tsx
import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchFundamentalData } from '../services/api';
import { FundamentalData, CalculatedMetrics, FundamentalState, MetricItem } from '../types';
import ErrorDisplay from '../components/ErrorDisplay';
import QuarterlyBars from '../components/QuarterlyBars';
import { describeTrend, formatMetricValue, stateKey } from '../utils/fundamentals';
import { formatRelativeTime } from '../utils/time';
import styles from './StockFundamentalPage.module.css';
import appStyles from '../App.module.css';

const STATE_ROWS: { key: keyof FundamentalState; label: string; hint: string }[] = [
  { key: 'profitability', label: 'Profitability', hint: 'Margins and return on equity' },
  { key: 'growth', label: 'Growth', hint: 'Revenue and EPS year over year' },
  { key: 'cashflow', label: 'Cash flow', hint: 'Operating and free cash flow' },
  { key: 'balanceSheet', label: 'Balance sheet', hint: 'Debt to equity and liquidity' },
  { key: 'valuationContext', label: 'Valuation', hint: 'Price relative to earnings and sales' },
];

const METRIC_GROUPS: { title: string; keys: (keyof CalculatedMetrics)[] }[] = [
  { title: 'Profitability', keys: ['grossProfitMargin', 'operatingProfitMargin', 'netProfitMargin', 'roe'] },
  { title: 'Growth', keys: ['revenueGrowthYoY', 'revenueGrowthQoQ', 'epsGrowthYoY', 'epsGrowthQoQ'] },
  { title: 'Cash flow', keys: ['operatingCashFlow', 'latestFcf', 'fcfTrend', 'fcfConsistentPositive'] },
  { title: 'Financial health', keys: ['debtToEquity', 'currentRatio'] },
];

const STATUS_LABELS: Record<string, string> = { good: 'Good', neutral: 'Neutral', bad: 'Weak' };

// Display names for metrics whose backend names are abbreviated.
const METRIC_NAMES: Record<string, string> = {
  'Latest FCF': 'Free cash flow (latest quarter)',
  'FCF Trend': 'Free cash flow trend',
  'FCF Consistent Positive': 'Free cash flow positive every quarter',
  'Return on Equity (ROE)': 'Return on equity (ROE)',
};

const MetricRow: React.FC<{ item: MetricItem }> = ({ item }) => {
  const isBoolean = item.name === 'FCF Consistent Positive';
  const value = isBoolean ? (item.status === 'good' ? 'Yes' : 'No') : formatMetricValue(item);
  const trend = describeTrend(item.trend);
  const status = item.status && STATUS_LABELS[item.status];
  return (
    <tr>
      <th scope="row">{METRIC_NAMES[item.name] ?? item.name}</th>
      <td className={styles.value}>{value ?? (trend ? '' : '—')}</td>
      <td>
        {trend && (
          <span className={`${styles.trend} ${styles[`trend-${trend.tone}`]}`} title={trend.label}>
            {trend.symbol} {trend.label}
          </span>
        )}
      </td>
      <td>
        {status && (
          <span className={styles.status}>
            <span className={styles.dot} style={{ backgroundColor: item.color }} aria-hidden="true" />
            {status}
          </span>
        )}
      </td>
    </tr>
  );
};

const StockFundamentalPage: React.FC = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const [fundamentalData, setFundamentalData] = useState<FundamentalData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchFundamentalData(symbol)
      .then((data) => {
        if (!cancelled) setFundamentalData(data);
      })
      .catch((err) => {
        console.error('Error fetching fundamental data:', err);
        if (!cancelled) setError('Failed to fetch fundamental data. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  if (!symbol) {
    return <div className={appStyles.App}><h2>No stock symbol provided.</h2></div>;
  }

  const data = fundamentalData;

  return (
    <div className={appStyles.App}>
      <div className={styles.page}>
        <div className={styles.topBar}>
          <h2>Fundamentals for {symbol}</h2>
          <div className={styles.links}>
            <Link to={`/stock/${symbol}`}>Chart</Link>
            <Link to={`/stock/${symbol}/news`}>News</Link>
            <Link to={`/stock/${symbol}/analysis`}>AI analysis</Link>
          </div>
        </div>
        <p className={styles.meta}>
          From the last four quarterly statements (Financial Modeling Prep)
          {data?.last_updated && <>, updated {formatRelativeTime(data.last_updated)}</>}.
        </p>

        {loading && (
          <div className={styles.loading} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            <span>Loading financial statements...</span>
          </div>
        )}
        {error && <ErrorDisplay message={error} />}
        {!data && !loading && !error && <div className={styles.empty}>No fundamental data available for {symbol}.</div>}

        {data && !loading && !error && (
          <>
            <section aria-label="Fundamental state" className={styles.stateGrid}>
              {STATE_ROWS.map(({ key, label, hint }) => {
                const item = data.fundamentalState[key];
                return (
                  <div key={key} className={styles.stateCard}>
                    <span className={styles.stateLabel}>{label}</span>
                    <span className={`${styles.stateValue} ${styles[`state-${stateKey(item.status)}`] || ''}`}>
                      {item.status.replace(/([a-z])([A-Z])/g, '$1 $2')}
                    </span>
                    <span className={styles.stateHint}>{hint}</span>
                  </div>
                );
              })}
            </section>

            <section className={styles.card}>
              <h3>Quarterly trends</h3>
              <div className={styles.barsGrid}>
                {data.historicalRevenue && data.historicalRevenue.length > 0 && (
                  <QuarterlyBars title="Revenue" data={data.historicalRevenue} color="#10B981" prefix="$" />
                )}
                {data.historicalEPS && data.historicalEPS.length > 0 && (
                  <QuarterlyBars title="EPS" data={data.historicalEPS} color="#6366F1" prefix="$" decimals />
                )}
                {data.historicalFreeCashFlow && data.historicalFreeCashFlow.length > 0 && (
                  <QuarterlyBars title="Free cash flow" data={data.historicalFreeCashFlow} color="#F59E0B" prefix="$" />
                )}
              </div>
            </section>

            <section className={styles.card}>
              <h3>Metrics</h3>
              <div className={styles.metricsGrid}>
                {METRIC_GROUPS.map((group) => {
                  const items = group.keys
                    .map((key) => data.calculatedMetrics[key])
                    .filter((item): item is MetricItem => Boolean(item));
                  if (items.length === 0) return null;
                  return (
                    <table key={group.title} className={styles.metricsTable}>
                      <caption>{group.title}</caption>
                      <tbody>
                        {items.map((item) => <MetricRow key={item.name} item={item} />)}
                      </tbody>
                    </table>
                  );
                })}
              </div>
              <p className={styles.note}>
                Trends compare the latest quarter with the one before. Status colors come from the same rules that
                produce the fundamental state above.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default StockFundamentalPage;
