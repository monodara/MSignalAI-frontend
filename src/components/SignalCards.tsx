// frontend/src/components/SignalCards.tsx
import React from 'react';
import { StockState } from '../types';
import {
  SignalDisplay,
  Tone,
  describeTrend,
  describeMomentum,
  describeMacd,
  describeRsi,
  describeBollinger,
  describeVolatility,
  describeDivergence,
  describeSentiment,
  describeImpact,
} from '../utils/signals';
import styles from './SignalCards.module.css';

interface SignalCardsProps {
  state: StockState;
}

const Badge: React.FC<{ display: SignalDisplay }> = ({ display }) => (
  <span className={`${styles.badge} ${styles[display.tone]}`}>{display.label}</span>
);

const Row: React.FC<{ name: string; display: SignalDisplay }> = ({ name, display }) => (
  <div className={styles.row}>
    <span className={styles.rowName}>{name}</span>
    <Badge display={display} />
  </div>
);

const FUNDAMENTAL_ROWS: { key: keyof StockState['fundamental_state']; name: string }[] = [
  { key: 'profitability', name: 'Profitability' },
  { key: 'growth', name: 'Growth' },
  { key: 'cashflow', name: 'Cash flow' },
  { key: 'balanceSheet', name: 'Balance sheet' },
  { key: 'valuationContext', name: 'Valuation' },
];

const SignalCards: React.FC<SignalCardsProps> = ({ state }) => {
  const tech = state.technical_state;
  const news = state.news_state;

  return (
    <div className={styles.grid}>
      <section className={styles.card} aria-label="Technical signals">
        <h4 className={styles.cardTitle}>Technical</h4>
        <Row name="Trend" display={describeTrend(tech.overall_trend)} />
        <Row name="Momentum" display={describeMomentum(tech.momentum_assessment)} />
        <Row name="MACD" display={describeMacd(tech.macd_status)} />
        <Row name="RSI" display={describeRsi(tech.rsi_status)} />
        <Row name="Bollinger Bands" display={describeBollinger(tech.bollinger_status)} />
        <Row name="Volatility" display={describeVolatility(tech.volatility_assessment)} />
        <div className={styles.row}>
          <span className={styles.rowName}>Divergences</span>
          {tech.divergences.length === 0 ? (
            <span className={styles.muted}>None detected</span>
          ) : (
            <span className={styles.badges}>
              {tech.divergences.map((d) => (
                <Badge key={d} display={describeDivergence(d)} />
              ))}
            </span>
          )}
        </div>
      </section>

      <section className={styles.card} aria-label="Fundamental signals">
        <h4 className={styles.cardTitle}>Fundamentals</h4>
        {FUNDAMENTAL_ROWS.map(({ key, name }) => {
          const item = state.fundamental_state[key];
          const status = item?.status ?? 'Unknown';
          const tone: Tone = status === 'Unknown' ? 'unknown' : 'neutral';
          return (
            <div className={styles.row} key={key}>
              <span className={styles.rowName}>{name}</span>
              <span className={`${styles.badge} ${styles[tone]}`}>
                <span
                  className={styles.dot}
                  style={{ backgroundColor: item?.color || '#9CA3AF' }}
                  aria-hidden="true"
                />
                {status}
              </span>
            </div>
          );
        })}
      </section>

      <section className={styles.card} aria-label="News signals">
        <h4 className={styles.cardTitle}>News (last 7 days)</h4>
        <Row name="Sentiment" display={describeSentiment(news.overall_sentiment)} />
        <Row name="Impact" display={describeImpact(news.overall_impact)} />
        <div className={styles.headlines}>
          <span className={styles.rowName}>Key headlines</span>
          {news.significant_headlines.length === 0 ? (
            <span className={styles.muted}>No significant headlines</span>
          ) : (
            <ul>
              {news.significant_headlines.slice(0, 5).map((headline) => (
                <li key={headline}>{headline}</li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};

export default SignalCards;
