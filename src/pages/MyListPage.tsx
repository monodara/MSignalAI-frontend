// frontend/src/pages/MyListPage.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyStockList, removeStockFromMyList } from '../utils/localStorage';
import { useToast } from '../components/Toast';
import MiniSparkline from '../components/MiniSparkline';
import { fetchCachedAnalyses, fetchQuote } from '../services/api';
import { CachedAnalysisSummary, Quote } from '../types';
import { changeDirection, formatChange, formatDate, formatPrice } from '../utils/format';
import { formatRelativeTime } from '../utils/time';
import styles from './MyListPage.module.css';
import appStyles from '../App.module.css';

type QuoteState = { status: 'loading' } | { status: 'ok'; quote: Quote } | { status: 'error' };

// The free Twelve Data plan allows only a few requests per minute, so quotes are fetched a few at a
// time instead of all at once.
const QUOTE_CONCURRENCY = 3;

const SPARKLINE_COLORS = { up: '#10B981', down: '#EF4444', flat: '#9CA3AF' };

const biasClass = (bias: string): string =>
  bias.toLowerCase().includes('bull') ? styles.bullish : bias.toLowerCase().includes('bear') ? styles.bearish : styles.neutral;

const MyListPage: React.FC = () => {
  const [myStocks, setMyStocks] = useState<string[]>(() => getMyStockList());
  const [quotes, setQuotes] = useState<Record<string, QuoteState>>({});
  const [analyses, setAnalyses] = useState<Record<string, CachedAnalysisSummary>>({});
  const { showToast, toast } = useToast();

  // Load quotes once for the symbols in the list when the page opens.
  useEffect(() => {
    const symbols = getMyStockList();
    if (symbols.length === 0) return;
    let cancelled = false;

    setQuotes(Object.fromEntries(symbols.map((s) => [s, { status: 'loading' } as QuoteState])));

    const queue = [...symbols];
    const worker = async () => {
      while (!cancelled && queue.length > 0) {
        const symbol = queue.shift() as string;
        try {
          const quote = await fetchQuote(symbol);
          if (!cancelled) setQuotes((prev) => ({ ...prev, [symbol]: { status: 'ok', quote } }));
        } catch {
          if (!cancelled) setQuotes((prev) => ({ ...prev, [symbol]: { status: 'error' } }));
        }
      }
    };
    Array.from({ length: Math.min(QUOTE_CONCURRENCY, symbols.length) }).forEach(() => worker());

    fetchCachedAnalyses(symbols)
      .then((result) => {
        if (!cancelled) setAnalyses(result);
      })
      .catch((err) => console.error('Error fetching cached analyses:', err));

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRemoveStock = (symbol: string) => {
    removeStockFromMyList(symbol);
    showToast(`${symbol} removed from your watchlist`);
    setMyStocks(getMyStockList());
  };

  return (
    <div className={appStyles.App}>
      <div className={styles.page}>
        <h2 className={styles['my-list-title']}>My Watchlist</h2>
        <p className={styles.meta}>Daily closing prices. Saved in this browser only.</p>

        {myStocks.length === 0 ? (
          <div className={styles.empty}>
            <p>Your watchlist is empty.</p>
            <p>
              Open a stock, for example <Link to="/stock/AAPL">AAPL</Link>, and choose “Add to watchlist”.
            </p>
          </div>
        ) : (
          <ul className={styles['stock-list']}>
            {myStocks.map((symbol) => {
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
