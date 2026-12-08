// frontend/src/utils/format.ts

export const formatPrice = (value?: number | null, currency?: string): string => {
  if (value === undefined || value === null || Number.isNaN(value)) return '—';
  const formatted = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency && currency !== 'USD' ? `${formatted} ${currency}` : `$${formatted}`;
};

export const formatChange = (change?: number | null, changePercent?: number | null): string => {
  if (change === undefined || change === null || changePercent === undefined || changePercent === null) return '—';
  const sign = change > 0 ? '+' : change < 0 ? '−' : '';
  return `${sign}${Math.abs(change).toFixed(2)} (${sign}${Math.abs(changePercent).toFixed(2)}%)`;
};

export type Direction = 'up' | 'down' | 'flat';

export const changeDirection = (change?: number | null): Direction => {
  if (!change) return 'flat';
  return change > 0 ? 'up' : 'down';
};

/** Formats a "YYYY-MM-DD" or ISO date as e.g. "Dec 5, 2026". */
export const formatDate = (value?: string): string => {
  if (!value) return '';
  // A bare date is parsed as UTC midnight; format it in UTC so it does not shift a day.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};
