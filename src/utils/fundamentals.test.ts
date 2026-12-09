import { describeTrend, formatCompact, formatMetricValue, quarterLabel, stateKey } from './fundamentals';

describe('formatCompact', () => {
  it.each([
    [43831000000, '$', '$43.8B'],
    [-1250000, '$', '−$1.25M'],
    [120000000000, '', '120B'],
    [2.5e12, '', '2.50T'],
    [950, '', '950.00'],
  ])('%p -> %s', (value, prefix, expected) => {
    expect(formatCompact(value, prefix)).toBe(expected);
  });
});

describe('formatMetricValue', () => {
  const item = (name: string, value: string) => ({ name, value });

  it('shortens large amounts and keeps ratios and percentages', () => {
    expect(formatMetricValue(item('Latest FCF', '43,831,000,000'))).toBe('$43.8B');
    expect(formatMetricValue(item('Gross Profit Margin', '74.82%'))).toBe('74.82%');
    expect(formatMetricValue(item('Debt to Equity', '0.14'))).toBe('0.14');
  });

  it('returns null for missing values', () => {
    expect(formatMetricValue(item('FCF Trend', 'N/A'))).toBeNull();
  });
});

describe('describeTrend', () => {
  it('maps backend trend words to arrows', () => {
    expect(describeTrend('up')?.label).toBe('Rising');
    expect(describeTrend('decreasing')?.tone).toBe('down');
    expect(describeTrend('volatile')?.label).toBe('Volatile');
    expect(describeTrend('unknown')).toBeNull();
    expect(describeTrend(undefined)).toBeNull();
  });
});

describe('quarterLabel and stateKey', () => {
  it('labels quarters and normalizes state names', () => {
    expect(quarterLabel('2026-09-28')).toBe("Q3 '26");
    expect(quarterLabel('2026-01-31')).toBe("Q1 '26");
    expect(stateKey('LossMaking')).toBe('lossmaking');
  });
});
