import { changeDirection, formatChange, formatDate, formatPrice } from './format';

describe('formatPrice', () => {
  it('formats USD with a dollar sign and two decimals', () => {
    expect(formatPrice(1234.5)).toBe('$1,234.50');
    expect(formatPrice(1234.5, 'USD')).toBe('$1,234.50');
  });

  it('appends other currencies', () => {
    expect(formatPrice(10, 'EUR')).toBe('10.00 EUR');
  });

  it('shows a dash for missing values', () => {
    expect(formatPrice(undefined)).toBe('—');
    expect(formatPrice(null)).toBe('—');
    expect(formatPrice(NaN)).toBe('—');
  });
});

describe('formatChange', () => {
  it('signs gains and losses', () => {
    expect(formatChange(1.234, 0.7246)).toBe('+1.23 (+0.72%)');
    expect(formatChange(-2.5, -1.1)).toBe('−2.50 (−1.10%)');
    expect(formatChange(0, 0)).toBe('0.00 (0.00%)');
  });

  it('shows a dash when the change is unknown', () => {
    expect(formatChange(null, null)).toBe('—');
    expect(formatChange(1, undefined)).toBe('—');
  });
});

describe('changeDirection', () => {
  it.each([
    [1, 'up'],
    [-0.01, 'down'],
    [0, 'flat'],
    [null, 'flat'],
    [undefined, 'flat'],
  ])('%p is %s', (value, expected) => {
    expect(changeDirection(value as number | null | undefined)).toBe(expected);
  });
});

describe('formatDate', () => {
  it('does not shift a bare date across time zones', () => {
    expect(formatDate('2026-12-05')).toBe('Dec 5, 2026');
  });

  it('returns unparseable input unchanged', () => {
    expect(formatDate('garbage')).toBe('garbage');
    expect(formatDate(undefined)).toBe('');
  });
});
