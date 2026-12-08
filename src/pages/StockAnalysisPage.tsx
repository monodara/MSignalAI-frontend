// frontend/src/pages/StockAnalysisPage.tsx
import React, { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { fetchAgentAnalysis, fetchStockState } from '../services/api';
import { AgentAnalysis, StockState } from '../types';
import ErrorDisplay from '../components/ErrorDisplay';
import Disclaimer from '../components/Disclaimer';
import SignalCards from '../components/SignalCards';
import OutlookSection from '../components/OutlookSection';
import { formatRelativeTime } from '../utils/time';
import appStyles from '../App.module.css';
import styles from './StockAnalysisPage.module.css';

const TIMEFRAMES = [
  { value: '15min', label: '15m' },
  { value: '30min', label: '30m' },
  { value: '1day', label: '1D' },
  { value: '1week', label: '1W' },
];
const DEFAULT_TIMEFRAME = '1day';

// The AI analysis involves several data providers plus the model, and the first request after an
// idle period also has to wake the backend up, so tell the user what is going on while they wait.
const progressMessage = (elapsedSeconds: number): string => {
  if (elapsedSeconds < 4) return 'Collecting market data...';
  if (elapsedSeconds < 10) return 'Evaluating technical indicators, fundamentals and news...';
  if (elapsedSeconds < 25) return 'Generating the AI analysis...';
  return 'Still working. The server may be waking up after being idle, this can take up to a minute.';
};

const biasClassName = (bias: string): string => {
  const key = bias.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  return styles[key] || styles.unknown;
};

const StockAnalysisPage: React.FC = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const timeframeParam = searchParams.get('timeframe');
  const timeframe = TIMEFRAMES.some((t) => t.value === timeframeParam)
    ? (timeframeParam as string)
    : DEFAULT_TIMEFRAME;

  const [analysis, setAnalysis] = useState<AgentAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState<boolean>(true);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [stockState, setStockState] = useState<StockState | null>(null);
  const [stateLoading, setStateLoading] = useState<boolean>(true);
  const [stateError, setStateError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Signals the AI analysis is based on. They load independently so they show up first.
  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setStockState(null);
    setStateError(null);
    setStateLoading(true);

    fetchStockState(symbol, timeframe)
      .then((state) => {
        if (!cancelled) setStockState(state);
      })
      .catch((err) => {
        console.error('Error fetching stock state:', err);
        if (!cancelled) setStateError('Failed to load the underlying signals.');
      })
      .finally(() => {
        if (!cancelled) setStateLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbol, timeframe, reloadKey]);

  // The AI analysis itself.
  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setAnalysis(null);
    setAnalysisError(null);
    setAnalysisLoading(true);

    fetchAgentAnalysis(symbol, timeframe)
      .then((result) => {
        if (!cancelled) setAnalysis(result);
      })
      .catch((err) => {
        console.error('Error fetching agent analysis:', err);
        if (!cancelled) {
          setAnalysisError(err instanceof Error ? err.message : 'Failed to get the AI analysis. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setAnalysisLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbol, timeframe, reloadKey]);

  // Elapsed time while the analysis is loading, used for the progress message.
  useEffect(() => {
    if (!analysisLoading) {
      setElapsedSeconds(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => setElapsedSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [analysisLoading]);

  if (!symbol) {
    return <div className={appStyles.App}><h2>No stock symbol provided.</h2></div>;
  }

  const handleTimeframeChange = (value: string) => {
    setSearchParams({ timeframe: value }, { replace: true });
  };

  const handleRetry = () => setReloadKey((key) => key + 1);

  return (
    <div className={appStyles.App}>
      <div className={styles['analysis-container']}>
        <div className={styles.topBar}>
          <h2>AI Stock Analysis for {symbol}</h2>
          <div className={styles.links}>
            <Link to={`/stock/${symbol}`}>Chart</Link>
            <Link to={`/stock/${symbol}/news`}>News</Link>
            <Link to={`/stock/${symbol}/fundamental`}>Fundamentals</Link>
          </div>
        </div>

        <div className={styles.timeframes} role="group" aria-label="Analysis timeframe">
          <span className={styles.timeframeLabel}>Timeframe</span>
          {TIMEFRAMES.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`${styles.timeframeButton} ${t.value === timeframe ? styles.active : ''}`}
              aria-pressed={t.value === timeframe}
              onClick={() => handleTimeframeChange(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <Disclaimer variant="banner" />

        <section className={styles['analysis-section']} aria-live="polite">
          <h3>AI Analysis</h3>

          {analysisLoading && (
            <div className={styles.loading} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              <span>{progressMessage(elapsedSeconds)}</span>
            </div>
          )}

          {analysisError && !analysisLoading && (
            <div>
              <ErrorDisplay message={analysisError} />
              <button type="button" className={styles.retryButton} onClick={handleRetry}>
                Try again
              </button>
            </div>
          )}

          {analysis && !analysisLoading && (
            <>
              <p className={styles.biasLine}>
                Overall bias:{' '}
                <span className={biasClassName(analysis.overall_bias)}>{analysis.overall_bias}</span>
              </p>
              {analysis.generated_at && (
                <p className={styles.meta}>
                  Generated {formatRelativeTime(analysis.generated_at)}. Analyses are cached for up to an hour.
                </p>
              )}

              <h4>Technical Summary</h4>
              <ReactMarkdown>{analysis.technical_summary}</ReactMarkdown>

              <h4>Fundamental Summary</h4>
              <ReactMarkdown>{analysis.fundamental_summary}</ReactMarkdown>

              {analysis.outlook_summary && (
                <>
                  <h4>Outlook from history (next 5 trading days)</h4>
                  <ReactMarkdown>{analysis.outlook_summary}</ReactMarkdown>
                </>
              )}

              <h4>Risk Factors</h4>
              <ul>
                {analysis.risk_factors.map((risk, index) => (
                  <li key={index}>{risk}</li>
                ))}
              </ul>
            </>
          )}
        </section>

        {timeframe === '1day' && (
          <section className={styles['analysis-section']}>
            <h3>What history says (next 5 trading days)</h3>
            <OutlookSection symbol={symbol} reloadKey={reloadKey} />
          </section>
        )}

        <section className={styles['analysis-section']}>
          <h3>Signals behind this analysis</h3>
          <p className={styles.meta}>
            These are the rule-based readings the AI was given. Compare them with its conclusions.
          </p>

          {stateLoading && (
            <div className={styles.loading} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              <span>Loading signals...</span>
            </div>
          )}
          {stateError && !stateLoading && <ErrorDisplay message={stateError} />}
          {stockState && !stateLoading && <SignalCards state={stockState} />}
        </section>
      </div>
    </div>
  );
};

export default StockAnalysisPage;
