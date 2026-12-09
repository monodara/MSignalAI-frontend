// frontend/src/pages/MyListPage.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyStockList, removeStockFromMyList } from '../utils/localStorage';
import { useToast } from '../components/Toast';
import MiniSparkline from '../components/MiniSparkline';
import { fetchCachedAnalyses, fetchForecast, fetchQuote, fetchSignalStats } from '../services/api';
import { CachedAnalysisSummary, Quote } from '../types';
import { OutlookSummary, WatchlistSort, runWithConcurrency, sortWatchlist, summarizeOutlook } from '../utils/watchlist';
import { changeDirection, formatChange, formatDate, formatPrice } from '../utils/format';
import { formatRelativeTime } from '../utils/time';
import styles from './MyListPage.module.css';
import appStyles from '../App.module.css';

type QuoteState = { status: 'loading' } | { status: 'ok'; quote: Quote } | { status: 'error' };
type OutlookLoad = { status: 'loading' } | { status: 'ok'; summary: OutlookSummary } | { status: 'error' };

// The free Twelve Data plan allows only a few requests per minute, so quotes are fetched a few at a
// time instead of all at once.
const QUOTE_CONCURRENCY = 3;
const OUTLOOK_CONCURRENCY = 2;

const SORT_OPTIONS: { value: WatchlistSort; label: string }[] = [
  { value: 'custom', label: 'Order added' },
  { value: 'change', label: 'Daily change' },
  { value: 'range', label: '5-day range width' },
  { value: 'signals', label: 'Active signals' },
];

const SPARKLINE_COLORS = { up: '#10B981', down: '#EF4444', flat: '#9CA3AF' };

const biasClass = (bias: string): string =>
  bias.toLowerCase().includes('bull') ? styles.bullish : bias.toLowerCase().includes('bear') ? styles.bearish : styles.neutral;

const MyListPage: React.FC = () => {
  const [myStocks, setMyStocks] = useState<string[]>(() => getMyStockList());
  const [quotes, setQuotes] = useState<Record<string, QuoteState>>({});
  const [analyses, setAnalyses] = useState<Record<string, CachedAnalysisSummary>>({});
  const [outlooks, setOutlooks] = useState<Record<string, OutlookLoad>>({});
  const [sort, setSort] = useState<WatchlistSort>('custom');
  const { showToast, toast } = useToast();

  // Load quotes, then the outlook (range and active signals), once when the page opens.
  useEffect(() => {
    const symbols = getMyStockList();
    if (symbols.length === 0) return;
    let cancelled = false;
    const isCancelled = () => cancelled;

    setQuotes(Object.fromEntries(symbols.map((s) => [s, { status: 'loading' } as QuoteState])));
    setOutlooks(Object.fromEntries(symbols.map((s) => [s, { status: 'loading' } as OutlookLoad])));

    const failedQuotes: string[] = [];
    const loadQuotes = runWithConcurrency(symbols, QUOTE_CONCURRENCY, async (symbol) => {
      try {
        const quote = await fetchQuote(symbol);
        if (!cancelled) setQuotes((prev) => ({ ...prev, [symbol]: { status: 'ok', quote } }));
      } catch {
        failedQuotes.push(symbol);
        if (!cancelled) setQuotes((prev) => ({ ...prev, [symbol]: { status: 'error' } }));
      }
    }, isCancelled);

    const retryFailedQuotes = () =>
      runWithConcurrency(failedQuotes, 1, async (symbol) => {
        try {
          const quote = await fetchQuote(symbol);
          if (!cancelled) setQuotes((prev) => ({ ...prev, [symbol]: { status: 'ok', quote } }));
        } catch {
          // Stays "Price unavailable".
        }
      }, isCancelled);

    // The range backtest and signal history take a few seconds of server CPU per stock the first
    // time (then they are cached for the day), so they start after the quotes, two stocks at a time.
    // Quotes that failed (usually the data provider's per-minute limit) are retried once afterwards,
    // when the daily prices are already cached on the server.
    loadQuotes.then(() =>
      runWithConcurrency(symbols, OUTLOOK_CONCURRENCY, async (symbol) => {
        const [forecast, stats] = await Promise.allSettled([fetchForecast(symbol), fetchSignalStats(symbol)]);
        if (cancelled) return;
        if (forecast.status === 'rejected' && stats.status === 'rejected') {
          setOutlooks((prev) => ({ ...prev, [symbol]: { status: 'error' } }));
          return;
        }
        const summary = summarizeOutlook(
          forecast.status === 'fulfilled' ? forecast.value : null,
          stats.status === 'fulfilled' ? stats.value : null
        );
        setOutlooks((prev) => ({ ...prev, [symbol]: { status: 'ok', summary } }));
      }, isCancelled)
    ).then(retryFailedQuotes);

    fetchCachedAnalyses(symbols)
      .then((result) => {
        if (!cancelled) setAnalyses(result);
      })
      .catch((err) => console.error('Error fetching cached analyses:', err));

    return () => {
      cancelled = true;
    };
  }, []);

  const loadedQuotes = Object.fromEntries(
    Object.entries(quotes).map(([s, q]) => [s, q.status === 'ok' ? q.quote : undefined])
  );
  const loadedOutlooks = Object.fromEntries(
    Object.entries(outlooks).map(([s, o]) => [s, o.status === 'ok' ? o.summary : undefined])
  );
  const sortedStocks = sortWatchlist(myStocks, sort, loadedQuotes, loadedOutlooks);

  const handleRemoveStock = (symbol: string) => {
    removeStockFromMyList(symbol);
    showToast(`${symbol} removed from your watchlist`);
    setMyStocks(getMyStockList());
  };

  return (
    <div className={appStyles.App}>
      <div className={styles.page}>
        <div className={styles.titleRow}>
          <div>
            <h2 className={styles['my-list-title']}>My Watchlist</h2>
            <p className={styles.meta}>
              Daily closing prices. 5-day range: half-width of the 80% expected range. Saved in this browser only.
            </p>
          </div>
          {myStocks.length > 1 && (
            <label className={styles.sort}>
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value as WatchlistSort)}>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {myStocks.length === 0 ? (
          <div className={styles.empty}>
            <p>Your watchlist is empty.</p>
            <p>
              Open a stock, for example <Link to="/stock/AAPL">AAPL</Link>, and choose “Add to watchlist”.
            </p>
          </div>
        ) : (
          <ul className={styles['stock-list']}>
            {sortedStocks.map((symbol) => {
              const state = quotes[symbol];
              const quote = state?.status === 'ok' ? state.quote : undefined;
              const direction = changeDirection(quote?.change);
              const analysis = analyses[symbol];
              return (
                <li key={symbol} className={styles['stock-list-item']}>
                  <Link to={`/stock/${symbol}`} className={styles.symbolCell}>
                    <span className={styles.symbol}>{symbol}</span>
                    {quote?.exchange && <span className={styles.exchange}>{quote.exchange}</span>}
                  </Link>

                  <div className={styles.priceCell}>
                    {!state || state.status === 'loading' ? (
                      <span className={styles.skeleton} aria-label="Loading price" />
                    ) : state.status === 'error' ? (
                      <span className={styles.muted}>Price unavailable</span>
                    ) : (
                      <>
                        <span className={styles.price}>{formatPrice(quote?.close, quote?.currency)}</span>
                        <span className={`${styles.change} ${styles[direction]}`}>
                          {formatChange(quote?.change, quote?.change_percent)}
                        </span>
                        {quote?.datetime && <span className={styles.muted}>{formatDate(quote.datetime)}</span>}
                      </>
                    )}
                  </div>

                  <div className={styles.sparkCell}>
                    {quote?.history && (
                      <MiniSparkline
                        values={quote.history}
                        color={SPARKLINE_COLORS[direction]}
                        label={`${symbol} price over the last ${quote.history.length} trading days`}
                      />
                    )}
                  </div>

                  <div className={styles.rangeCell}>
                    {(() => {
                      const o = outlooks[symbol];
                      if (!o || o.status === 'loading') return <span className={styles.skeletonSmall} aria-label="Loading range" />;
                      if (o.status === 'error' || o.summary.range80Pct === null) return <span className={styles.muted}>—</span>;
                      return (
                        <>
                          <span className={styles.rangeValue}>±{o.summary.range80Pct.toFixed(1)}%</span>
                          <span className={styles.muted}>5-day 80% range</span>
                        </>
                      );
                    })()}
                  </div>

                  <div className={styles.signalsCell}>
                    {(() => {
                      const o = outlooks[symbol];
                      if (!o || o.status === 'loading') return <span className={styles.skeletonSmall} aria-label="Loading signals" />;
                      if (o.status === 'error') return <span className={styles.muted}>—</span>;
                      if (o.summary.activeSignals.length === 0) return <span className={styles.muted}>No active signals</span>;
                      return o.summary.activeSignals.map((signal) => (
                        <span
                          key={signal.label}
                          className={`${styles.signalChip} ${signal.significant ? styles.signalSignificant : ''}`}
                          title={signal.significant
                            ? 'Historically different from a random day (q < 0.05)'
                            : 'Not historically different from a random day'}
                        >
                          {signal.label}
                        </span>
                      ));
                    })()}
                  </div>

                  <div className={styles.aiCell}>
                    {analysis ? (
                      <Link to={`/stock/${symbol}/analysis`} className={styles.aiLink}>
                        <span className={`${styles.bias} ${biasClass(analysis.overall_bias)}`}>{analysis.overall_bias}</span>
                        {analysis.generated_at && (
                          <span className={styles.muted}>AI, {formatRelativeTime(analysis.generated_at)}</span>
                        )}
                      </Link>
                    ) : (
                      <Link to={`/stock/${symbol}/analysis`} className={styles.analyzeLink}>Analyze with AI</Link>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveStock(symbol)}
                    className={styles.removeButton}
                    aria-label={`Remove ${symbol} from watchlist`}
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {toast}
    </div>
  );
};

export default MyListPage;
