import { formatLogReturn, formatPctFrom, formatShare, isSignificant, modelLabel, selectedVariantStats } from './outlook';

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

describe('selected range variant', () => {
  const stats = (coverage80: number) => ({ coverage_50: 0.5, coverage_80: coverage80, width_80_pct: 8, interval_score: 10 });
  const forecast = {
    symbol: 'X',
    status: 'success' as const,
    horizon: 5,
    model: 'ewma' as const,
    variant: 'calibrated' as const,
    backtest: { origins: 200, independent_windows: 40, models: { ewma: { normal: stats(0.76), calibrated: stats(0.8) } } },
  };

  it('picks the stats of the variant that draws the live range', () => {
    expect(selectedVariantStats(forecast)?.coverage_80).toBe(0.8);
    expect(selectedVariantStats({ ...forecast, variant: undefined })?.coverage_80).toBe(0.76);
  });

  it('labels calibrated models', () => {
    expect(modelLabel(forecast)).toBe('EWMA volatility (calibrated)');
    expect(modelLabel({ ...forecast, variant: 'normal' })).toBe('EWMA volatility');
  });
});
