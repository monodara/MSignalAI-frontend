import { formatLogReturn, formatPctFrom, formatShare, isSignificant } from './outlook';

describe('outlook formatting', () => {
  it('converts log returns to simple percentage changes', () => {
    expect(formatLogReturn(Math.log(1.02))).toBe('+2.00%');
    expect(formatLogReturn(Math.log(0.97))).toBe('−3.00%');
    expect(formatLogReturn(0)).toBe('0.00%');
    expect(formatLogReturn(undefined)).toBe('—');
  });

  it('formats shares as whole percentages', () => {
    expect(formatShare(0.634)).toBe('63%');
    expect(formatShare(1)).toBe('100%');
    expect(formatShare(null)).toBe('—');
  });

  it('formats the distance from a reference price', () => {
    expect(formatPctFrom(94, 100)).toBe('−6.0%');
    expect(formatPctFrom(106.5, 100)).toBe('+6.5%');
  });

  it('treats p below 0.05 as significant', () => {
    expect(isSignificant(0.049)).toBe(true);
    expect(isSignificant(0.05)).toBe(false);
    expect(isSignificant(undefined)).toBe(false);
  });
});
