// frontend/src/components/MarketETFs.tsx
import React from 'react';
import { Link } from 'react-router-dom';
import { MarketETF } from '../types';
import MiniSparkline from './MiniSparkline';
import { changeDirection, formatChange, formatDate, formatPrice } from '../utils/format';
import styles from './MarketETFs.module.css';

interface MarketETFsProps {
  marketETFs: MarketETF[];
  loading: boolean;
}

const SPARKLINE_COLORS = { up: '#10B981', down: '#EF4444', flat: '#9CA3AF' };

const MarketETFs: React.FC<MarketETFsProps> = ({ marketETFs, loading }) => {
  const asOf = marketETFs.find((etf) => etf.datetime)?.datetime;

  return (
    <section className={styles['market-index-container']} aria-labelledby="market-index-title">
      <div className={styles.titleRow}>
        <h2 id="market-index-title" className={styles['market-index-title']}>Market Indexes</h2>
        {asOf && <span className={styles.asOf}>Daily close, {formatDate(asOf)}</span>}
      </div>

      <div className={styles['market-index-list']}>
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={`${styles['market-index-card']} ${styles.skeleton}`} aria-hidden="true" />
            ))
          : marketETFs.map((etf) => {
              const direction = changeDirection(etf.change);
              return (
                <Link
                  key={etf.symbol}
                  to={`/stock/${etf.symbol}`}
                  className={styles['market-index-card']}
                  aria-label={`${etf.display_name} (${etf.symbol}), open chart`}
                >
                  <div className={styles.cardHeader}>
                    <span className={styles['market-index-name']}>{etf.display_name}</span>
                    <span className={styles.symbol}>{etf.symbol}</span>
                  </div>
                  {etf.error ? (
                    <span className={styles.cardError}>Data unavailable right now</span>
                  ) : (
                    <>
                      <span className={styles['market-index-value']}>{formatPrice(etf.close, etf.currency)}</span>
                      <span className={`${styles['market-index-change']} ${styles[direction]}`}>
                        {formatChange(etf.change, etf.change_percent)}
                      </span>
                      {etf.history && (
                        <MiniSparkline
                          values={etf.history}
                          color={SPARKLINE_COLORS[direction]}
                          width={160}
                          label={`${etf.display_name} price over the last ${etf.history.length} trading days`}
                        />
                      )}
                    </>
                  )}
                </Link>
              );
            })}
      </div>
    </section>
  );
};

export default MarketETFs;
