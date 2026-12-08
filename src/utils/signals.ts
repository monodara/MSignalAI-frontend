// frontend/src/utils/signals.ts
// Turns the backend's machine-readable states (e.g. "bullish_crossover_above_zero")
// into a readable label and a colour tone for the UI.

export type Tone = 'positive' | 'negative' | 'caution' | 'neutral' | 'unknown';

export interface SignalDisplay {
  label: string;
  tone: Tone;
}

const UNKNOWN_VALUES = ['', 'unknown', 'insufficient_data'];

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const humanize = (value: string): string =>
  capitalize(
    value
      .replace(/_above_zero$/, ', above zero')
      .replace(/_below_zero$/, ', below zero')
      .replace(/_/g, ' ')
  );

const isUnknown = (value?: string): boolean => !value || UNKNOWN_VALUES.includes(value);

const unknownDisplay = (value?: string): SignalDisplay => ({
  label: value === 'insufficient_data' ? 'Not enough data' : 'Unknown',
  tone: 'unknown',
});

export const describeTrend = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  if (value === 'uptrend') return { label: 'Uptrend', tone: 'positive' };
  if (value === 'downtrend') return { label: 'Downtrend', tone: 'negative' };
  return { label: humanize(value as string), tone: 'neutral' };
};

export const describeMomentum = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  const v = value as string;
  if (v.includes('bullish')) return { label: humanize(v), tone: 'positive' };
  if (v.includes('bearish')) return { label: humanize(v), tone: 'negative' };
  if (v === 'mixed') return { label: 'Mixed signals', tone: 'caution' };
  return { label: humanize(v), tone: 'neutral' };
};

export const describeMacd = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  const v = value as string;
  if (v.startsWith('bullish')) return { label: humanize(v), tone: 'positive' };
  if (v.startsWith('bearish')) return { label: humanize(v), tone: 'negative' };
  return { label: humanize(v), tone: 'neutral' };
};

export const describeRsi = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  if (value === 'overbought') return { label: 'Overbought (above 70)', tone: 'caution' };
  if (value === 'oversold') return { label: 'Oversold (below 30)', tone: 'caution' };
  return { label: humanize(value as string), tone: 'neutral' };
};

export const describeBollinger = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  switch (value) {
    case 'walking_upper_band':
      return { label: 'Walking the upper band', tone: 'positive' };
    case 'walking_lower_band':
      return { label: 'Walking the lower band', tone: 'negative' };
    case 'squeezing':
      return { label: 'Squeeze (low volatility)', tone: 'caution' };
    default:
      return { label: humanize(value as string), tone: 'neutral' };
  }
};

export const describeVolatility = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  if (value === 'high' || value === 'expanding') return { label: humanize(value), tone: 'caution' };
  return { label: humanize(value as string), tone: 'neutral' };
};

export const describeDivergence = (value: string): SignalDisplay => {
  const label = humanize(value).replace(/ macd /i, ' MACD ').replace(/ rsi /i, ' RSI ');
  if (value.startsWith('bullish')) return { label, tone: 'positive' };
  if (value.startsWith('bearish')) return { label, tone: 'negative' };
  return { label, tone: 'neutral' };
};

export const describeSentiment = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  if (value === 'positive') return { label: 'Positive', tone: 'positive' };
  if (value === 'negative') return { label: 'Negative', tone: 'negative' };
  return { label: humanize(value as string), tone: 'neutral' };
};

export const describeImpact = (value?: string): SignalDisplay => {
  if (isUnknown(value)) return unknownDisplay(value);
  if (value === 'high') return { label: 'High', tone: 'caution' };
  return { label: humanize(value as string), tone: 'neutral' };
};
