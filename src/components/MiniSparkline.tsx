// frontend/src/components/MiniSparkline.tsx
import React from 'react';

interface MiniSparklineProps {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  /** Accessible description, e.g. "30-day price trend". */
  label?: string;
}

/**
 * A tiny dependency-free SVG line chart for cards and lists. The full charting library is only
 * loaded on the chart page, so the home page stays light.
 */
const MiniSparkline: React.FC<MiniSparklineProps> = ({
  values,
  width = 120,
  height = 36,
  color = '#9CA3AF',
  label = 'Price trend',
}) => {
  const points = values.filter((v) => Number.isFinite(v));
  if (points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const pad = 2;
  const step = (width - pad * 2) / (points.length - 1);

  const path = points
    .map((v, i) => {
      const x = pad + i * step;
      const y = pad + (height - pad * 2) * (1 - (v - min) / range);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <path d={path} fill="none" stroke={color} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

export default MiniSparkline;
