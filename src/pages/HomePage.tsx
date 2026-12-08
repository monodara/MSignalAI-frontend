// frontend/src/pages/HomePage.tsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarketETFsContext } from '../context/MarketETFsContext';
import MarketETFs from '../components/MarketETFs';
import ErrorDisplay from '../components/ErrorDisplay';
import styles from './HomePage.module.css';

// A fixed list keeps the home page cheap: it does not spend data provider quota on quotes
// for stocks the visitor may never open.
const POPULAR_STOCKS = [
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'NVDA', name: 'NVIDIA' },
  { symbol: 'AMZN', name: 'Amazon' },
  { symbol: 'GOOGL', name: 'Alphabet' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'META', name: 'Meta' },
  { symbol: 'JPM', name: 'JPMorgan Chase' },
];

const FEATURES = [
  {
    title: 'Rule-based signals',
    text: 'MACD, RSI and Bollinger Bands are turned into explicit trend, momentum and divergence signals.',
  },
  {
    title: 'Fundamentals and news',
    text: 'Quarterly statements are scored for profitability, growth and balance sheet health; news is classified by sentiment and impact.',
  },
  {
    title: 'AI interpretation',
    text: 'Gemini explains what the signals mean together, and shows the inputs it was given so you can check its reasoning.',
  },
];

const HomePage: React.FC = () => {
  const { marketETFs, loading: etfsLoading, error: etfsError } = useMarketETFsContext();
  const [slowLoading, setSlowLoading] = useState(false);

  // The backend scales to zero, so the first load after idle time can take several seconds.
  useEffect(() => {
    if (!etfsLoading) {
      setSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setSlowLoading(true), 3000);
    return () => clearTimeout(timer);
  }, [etfsLoading]);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <h2 className={styles.heroTitle}>Technical, fundamental and news signals, explained by AI</h2>
        <p className={styles.heroText}>
          Search any US stock to see its chart and indicators, or let the AI walk you through what the
          signals say.
        </p>
        <div className={styles.heroActions}>
          <Link to="/stock/AAPL/analysis" className={styles.primaryAction}>
            Try an AI analysis of AAPL
          </Link>
          <Link to="/ai-chat" className={styles.secondaryAction}>
            Ask MSignalAI a question
          </Link>
        </div>
      </section>

      {etfsError && <ErrorDisplay message={etfsError} />}
      {etfsLoading && slowLoading && (
        <p role="status" className={styles.wakingUp}>
          The server is waking up after being idle. This can take up to a minute on the first visit...
        </p>
      )}

      <MarketETFs marketETFs={marketETFs} loading={etfsLoading} />

      <section className={styles.section} aria-labelledby="popular-title">
        <h2 id="popular-title" className={styles.sectionTitle}>Popular stocks</h2>
        <div className={styles.chips}>
          {POPULAR_STOCKS.map((stock) => (
            <Link key={stock.symbol} to={`/stock/${stock.symbol}`} className={styles.chip}>
              <span className={styles.chipSymbol}>{stock.symbol}</span>
              <span className={styles.chipName}>{stock.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="how-title">
        <h2 id="how-title" className={styles.sectionTitle}>How it works</h2>
        <div className={styles.features}>
          {FEATURES.map((feature, index) => (
            <div key={feature.title} className={styles.feature}>
              <span className={styles.featureStep}>{index + 1}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
