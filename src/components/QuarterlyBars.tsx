// frontend/src/components/QuarterlyBars.tsx
import React from 'react';
import { formatCompact, quarterLabel } from '../utils/fundamentals';
import styles from './QuarterlyBars.module.css';

interface QuarterlyBarsProps {
  title: string;
  data: { date: string; value: number }[];
  color: string;
  /** Prefix for values, e.g. "$" for amounts. */
  prefix?: string;
  /** Show small values with decimals instead of a compact unit (e.g. EPS). */
  decimals?: boolean;
}

const HEIGHT = 140;
const LABEL_SPACE = 18;

/**
 * Quarterly values as labelled bars. Bars below zero are drawn downwards from a zero line, so
 * negative quarters (e.g. negative free cash flow) are visible as such.
 */
const QuarterlyBars: React.FC<QuarterlyBarsProps> = ({ title, data, color, prefix = '', decimals = false }) => {
  if (data.length === 0) return null;
  const format = (v: number) =>
    decimals ? `${v < 0 ? '−' : ''}${prefix}${Math.abs(v).toFixed(2)}` : formatCompact(v, prefix);

  const max = Math.max(0, ...data.map((d) => d.value));
  const min = Math.min(0, ...data.map((d) => d.value));
  const range = max - min || 1;
  const plot = HEIGHT - 2 * LABEL_SPACE;
  const zeroY = LABEL_SPACE + (max / range) * plot;
  const slot = 100 / data.length;

  const first = data[0].value;
  const last = data[data.length - 1].value;
  const change = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : null;

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>
        <span className={styles.title}>{title}</span>
        <span className={styles.latest}>{format(last)}</span>
        {change !== null && data.length > 1 && (
          <span className={change >= 0 ? styles.up : styles.down}>
            {change >= 0 ? '+' : '−'}{Math.abs(change).toFixed(0)}% over {data.length - 1} quarters
          </span>
        )}
      </figcaption>
      <svg
        className={styles.chart}
        viewBox={`0 0 100 ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${title} by quarter: ${data.map((d) => `${quarterLabel(d.date)} ${format(d.value)}`).join(', ')}`}
      >
        <line x1="0" x2="100" y1={zeroY} y2={zeroY} className={styles.zero} vectorEffect="non-scaling-stroke" />
        {data.map((d, i) => {
          const h = (Math.abs(d.value) / range) * plot;
          const y = d.value >= 0 ? zeroY - h : zeroY;
          return (
            <rect
              key={d.date}
              x={i * slot + slot * 0.2}
              width={slot * 0.6}
              y={y}
              height={Math.max(h, 0.5)}
              fill={d.value >= 0 ? color : '#EF4444'}
              rx="0.6"
            />
          );
        })}
      </svg>
      {/* Labels are HTML so text is not stretched by the SVG's non-uniform scaling. */}
      <div className={styles.labels} style={{ gridTemplateColumns: `repeat(${data.length}, 1fr)` }}>
        {data.map((d) => (
          <div key={d.date} className={styles.label}>
            <span className={styles.value}>{format(d.value)}</span>
            <span className={styles.quarter}>{quarterLabel(d.date)}</span>
          </div>
        ))}
      </div>
    </figure>
  );
};

export default QuarterlyBars;
