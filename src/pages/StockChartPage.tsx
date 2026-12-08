// frontend/src/pages/StockChartPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchQuote, fetchStockData } from '../services/api';
import { Quote, StockData } from '../types';
import StockChart from '../components/StockChart';
import { useToast } from '../components/Toast';
import { getMyStockList, addStockToMyList, removeStockFromMyList } from '../utils/localStorage';
import { changeDirection, formatChange, formatDate, formatPrice } from '../utils/format';
import appStyles from '../App.module.css';
import styles from './StockChartPage.module.css';

const StockChartPage: React.FC = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const [stockData, setStockData] = useState<StockData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [interval, setInterval] = useState<string>('1day');
  const [isStockInList, setIsStockInList] = useState<boolean>(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(true);
  const { showToast, toast } = useToast();

  // Fetch Stock Data for Chart
  const getStockData = useCallback(async (selectedSymbol: string, selectedInterval: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStockData(selectedSymbol, selectedInterval);
      setStockData(data);
    } catch (err) {
      console.error('Error fetching stock data:', err);
      setError('Failed to fetch stock data. Please try again.');
      setStockData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (symbol) {
      getStockData(symbol, interval);
      setIsStockInList(getMyStockList().includes(symbol));
    }
  }, [symbol, interval, getStockData]);

  // Header summary: latest daily close and change. Independent of the selected chart interval.
  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setQuote(null);
    setQuoteLoading(true);
    fetchQuote(symbol)
      .then((q) => {
        if (!cancelled) setQuote(q);
      })
      .catch((err) => console.error('Error fetching quote:', err))
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const handleToggleMyList = () => {
    if (!symbol) return;
    if (isStockInList) {
      removeStockFromMyList(symbol);
      showToast(`${symbol} removed from your watchlist`);
    } else {
      addStockToMyList(symbol);
      showToast(`${symbol} added to your watchlist`);
    }
    setIsStockInList(!isStockInList);
  };

  if (!symbol) {
    return <div className={appStyles.App}><h2>No stock symbol provided.</h2></div>;
  }

  const direction = changeDirection(quote?.change);
  const exchange = quote?.exchange || stockData?.meta.exchange;

  return (
    <div className={appStyles.App}>
      <div className={styles.header}>
        <div className={styles.summary}>
          <div className={styles.titleRow}>
            <h2 className={styles.symbol}>{symbol}</h2>
            {exchange && <span className={styles.exchange}>{exchange}</span>}
          </div>
          {quoteLoading ? (
            <div className={styles.priceSkeleton} aria-hidden="true" />
          ) : quote && quote.close !== undefined ? (
            <div className={styles.priceRow}>
              <span className={styles.price}>{formatPrice(quote.close, quote.currency)}</span>
              <span className={`${styles.change} ${styles[direction]}`}>
                {formatChange(quote.change, quote.change_percent)}
              </span>
              {quote.datetime && <span className={styles.asOf}>Close of {formatDate(quote.datetime)}</span>}
            </div>
          ) : (
            <span className={styles.asOf}>Price summary unavailable</span>
          )}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={handleToggleMyList}
            className={`${styles.action} ${isStockInList ? styles.actionActive : ''}`}
            aria-pressed={isStockInList}
          >
            {isStockInList ? '★ In watchlist' : '☆ Add to watchlist'}
          </button>
          <Link to={`/stock/${symbol}/news`} className={styles.action}>News</Link>
          <Link to={`/stock/${symbol}/fundamental`} className={styles.action}>Fundamentals</Link>
          <Link to={`/stock/${symbol}/analysis`} className={`${styles.action} ${styles.primary}`}>
            Analyze with AI
          </Link>
        </div>
      </div>

      <StockChart
        selectedSymbol={symbol}
        stockData={stockData}
        loading={loading}
        error={error}
        interval={interval}
        setInterval={setInterval}
      />
      {toast}
    </div>
  );
};

export default StockChartPage;
