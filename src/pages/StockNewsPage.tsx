// frontend/src/pages/StockNewsPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchStockNews } from '../services/api';
import { Event } from '../types';
import ErrorDisplay from '../components/ErrorDisplay';
import { formatDate } from '../utils/format';
import styles from './StockNewsPage.module.css';
import appStyles from '../App.module.css';

type SentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';
type SortOrder = 'impact' | 'newest';

const SENTIMENT_FILTERS: { value: SentimentFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'positive', label: 'Positive' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'negative', label: 'Negative' },
];

const IMPACT_RANK: Record<string, number> = { high: 3, medium: 2, low: 1, unknown: 0 };

const TYPE_LABELS: Record<string, string> = {
  earnings: 'Earnings',
  company_event: 'Company event',
  macro: 'Macro',
  sector: 'Sector',
  regulatory: 'Regulatory',
  sentiment: 'Market sentiment',
  unknown: 'Other',
};

const HORIZON_LABELS: Record<string, string> = {
  immediate: 'Immediate',
  short: 'Short term',
  mid: 'Medium term',
  long: 'Long term',
};

const BIAS_LABELS: Record<string, string> = {
  bullish: 'Bullish',
  bearish: 'Bearish',
  mixed: 'Mixed',
};

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// Tavily does not always return a domain, so fall back to the hostname of the article URL.
const sourceHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Source';
  }
};

const eventTime = (event: Event): number => {
  const raw = event.timestamp || event.raw_sources?.[0]?.published_at;
  const time = raw ? new Date(raw).getTime() : NaN;
  return Number.isNaN(time) ? 0 : time;
};

const StockNewsPage: React.FC = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const [news, setNews] = useState<Event[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sentimentFilter, setSentimentFilter] = useState<SentimentFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('impact');

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSentimentFilter('all');
    fetchStockNews(symbol)
      .then((fetched) => {
        if (!cancelled) setNews(fetched);
      })
      .catch((err) => {
        console.error('Error fetching stock news:', err);
        if (!cancelled) setError('Failed to fetch stock news. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const counts = useMemo(() => {
    const result = { positive: 0, neutral: 0, negative: 0, highImpact: 0 };
    news.forEach((event) => {
      if (event.sentiment === 'positive' || event.sentiment === 'neutral' || event.sentiment === 'negative') {
        result[event.sentiment] += 1;
      }
      if (event.impact?.level === 'high') result.highImpact += 1;
    });
    return result;
  }, [news]);

  const visibleNews = useMemo(() => {
    const filtered = sentimentFilter === 'all' ? news : news.filter((e) => e.sentiment === sentimentFilter);
    return [...filtered].sort((a, b) => {
      if (sortOrder === 'impact') {
        const byImpact = (IMPACT_RANK[b.impact?.level] ?? 0) - (IMPACT_RANK[a.impact?.level] ?? 0);
        if (byImpact !== 0) return byImpact;
      }
      return eventTime(b) - eventTime(a);
    });
  }, [news, sentimentFilter, sortOrder]);

  if (!symbol) {
    return <div className={appStyles.App}><h2>No stock symbol provided.</h2></div>;
  }

  const total = news.length;
  const pct = (n: number) => (total ? (n / total) * 100 : 0);

  return (
    <div className={appStyles.App}>
      <div className={styles.page}>
        <div className={styles.topBar}>
          <h2>News for {symbol}</h2>
          <div className={styles.links}>
            <Link to={`/stock/${symbol}`}>Chart</Link>
            <Link to={`/stock/${symbol}/fundamental`}>Fundamentals</Link>
            <Link to={`/stock/${symbol}/analysis`}>AI analysis</Link>
          </div>
        </div>
        <p className={styles.meta}>
          Articles from the last 7 days, classified by AI. Unrelated articles are left out.
        </p>

        {loading && (
          <div className={styles.loading} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            <span>Collecting and classifying recent news...</span>
          </div>
        )}
        {error && <ErrorDisplay message={error} />}

        {!loading && !error && total === 0 && (
          <div className={styles.empty}>No relevant news found for {symbol} in the last 7 days.</div>
        )}

        {!loading && !error && total > 0 && (
          <>
            <section className={styles.summary} aria-label="News summary">
              <div className={styles.summaryStats}>
                <div>
                  <span className={styles.statValue}>{total}</span>
                  <span className={styles.statLabel}>{total === 1 ? 'event' : 'events'}</span>
                </div>
                <div>
                  <span className={`${styles.statValue} ${counts.highImpact ? styles.caution : ''}`}>{counts.highImpact}</span>
                  <span className={styles.statLabel}>high impact</span>
                </div>
              </div>
              <div className={styles.sentimentBar} role="img"
                aria-label={`${counts.positive} positive, ${counts.neutral} neutral, ${counts.negative} negative`}>
                <span className={styles.barPositive} style={{ width: `${pct(counts.positive)}%` }} />
                <span className={styles.barNeutral} style={{ width: `${pct(counts.neutral)}%` }} />
                <span className={styles.barNegative} style={{ width: `${pct(counts.negative)}%` }} />
              </div>
              <div className={styles.legend}>
                <span><i className={styles.dotPositive} /> {counts.positive} positive</span>
                <span><i className={styles.dotNeutral} /> {counts.neutral} neutral</span>
                <span><i className={styles.dotNegative} /> {counts.negative} negative</span>
              </div>
            </section>

            <div className={styles.controls}>
              <div className={styles.filters} role="group" aria-label="Filter by sentiment">
                {SENTIMENT_FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    className={`${styles.filter} ${sentimentFilter === f.value ? styles.filterActive : ''}`}
                    aria-pressed={sentimentFilter === f.value}
                    onClick={() => setSentimentFilter(f.value)}
                  >
                    {f.label}
                    {f.value !== 'all' && <span className={styles.filterCount}>{counts[f.value]}</span>}
                  </button>
                ))}
              </div>
              <label className={styles.sort}>
                Sort by
                <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as SortOrder)}>
                  <option value="impact">Impact</option>
                  <option value="newest">Newest</option>
                </select>
              </label>
            </div>

            {visibleNews.length === 0 ? (
              <div className={styles.empty}>No {sentimentFilter} news.</div>
            ) : (
              <div className={styles['news-cards-container']}>
                {visibleNews.map((event) => {
                  const source = event.raw_sources?.[0];
                  const published = event.timestamp || source?.published_at;
                  const impact = event.impact?.level || 'unknown';
                  return (
                    <article key={event.id} className={styles['news-card']}>
                      <div className={styles.badges}>
                        <span className={`${styles.badge} ${styles[`impact-${impact}`]}`}>
                          {impact === 'unknown' ? 'Impact unknown' : `${capitalize(impact)} impact`}
                        </span>
                        <span className={`${styles.badge} ${styles[`sentiment-${event.sentiment}`]}`}>
                          {capitalize(event.sentiment)}
                        </span>
                        <span className={styles.badge}>{TYPE_LABELS[event.type] || TYPE_LABELS.unknown}</span>
                      </div>

                      <h3>{event.headline}</h3>
                      <p className={styles.summaryText}>{event.summary}</p>

                      {event.impact?.reason && (
                        <p className={styles.reason}><strong>Why it matters:</strong> {event.impact.reason}</p>
                      )}

                      <dl className={styles.details}>
                        {BIAS_LABELS[event.directional_bias] && (
                          <div><dt>Bias</dt><dd>{BIAS_LABELS[event.directional_bias]}</dd></div>
                        )}
                        {HORIZON_LABELS[event.time_horizon] && (
                          <div><dt>Horizon</dt><dd>{HORIZON_LABELS[event.time_horizon]}</dd></div>
                        )}
                        {event.price_relevance?.volatility_risk && event.price_relevance.volatility_risk !== 'unknown' && (
                          <div><dt>Volatility risk</dt><dd>{capitalize(event.price_relevance.volatility_risk)}</dd></div>
                        )}
                        {event.price_relevance?.gap_risk && (
                          <div><dt>Gap risk</dt><dd>Yes</dd></div>
                        )}
                        <div><dt>Confidence</dt><dd>{Math.round((event.confidence || 0) * 100)}%</dd></div>
                      </dl>

                      {event.tags && event.tags.length > 0 && (
                        <div className={styles.tags}>
                          {event.tags.slice(0, 6).map((tag) => (
                            <span key={tag} className={styles.tag}>{tag}</span>
                          ))}
                        </div>
                      )}

                      <div className={styles.source}>
                        {source?.url ? (
                          <a href={source.url} target="_blank" rel="noopener noreferrer">
                            {source.source || sourceHost(source.url)}
                          </a>
                        ) : (
                          <span>Source unavailable</span>
                        )}
                        {published && <span>{formatDate(published)}</span>}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StockNewsPage;
