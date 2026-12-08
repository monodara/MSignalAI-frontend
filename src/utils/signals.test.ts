import {
  describeBollinger,
  describeDivergence,
  describeMacd,
  describeMomentum,
  describeRsi,
  describeTrend,
} from './signals';

describe('signal descriptions', () => {
  it('turns MACD states into readable labels with a tone', () => {
    expect(describeMacd('bullish_above_zero')).toEqual({ label: 'Bullish, above zero', tone: 'positive' });
    expect(describeMacd('bearish_crossover_below_zero')).toEqual({
      label: 'Bearish crossover, below zero',
      tone: 'negative',
    });
  });

  it('treats missing data as unknown', () => {
    expect(describeMacd('insufficient_data')).toEqual({ label: 'Not enough data', tone: 'unknown' });
    expect(describeTrend(undefined)).toEqual({ label: 'Unknown', tone: 'unknown' });
    expect(describeTrend('unknown').tone).toBe('unknown');
  });

  it('describes trend, momentum, RSI and Bollinger states', () => {
    expect(describeTrend('uptrend').tone).toBe('positive');
    expect(describeTrend('sideways')).toEqual({ label: 'Sideways', tone: 'neutral' });
    expect(describeMomentum('moderate_bearish')).toEqual({ label: 'Moderate bearish', tone: 'negative' });
    expect(describeMomentum('mixed')).toEqual({ label: 'Mixed signals', tone: 'caution' });
    expect(describeRsi('overbought')).toEqual({ label: 'Overbought (above 70)', tone: 'caution' });
    expect(describeBollinger('walking_lower_band')).toEqual({ label: 'Walking the lower band', tone: 'negative' });
  });

  it('keeps indicator acronyms upper case in divergences', () => {
    expect(describeDivergence('bearish_rsi_divergence')).toEqual({ label: 'Bearish RSI divergence', tone: 'negative' });
    expect(describeDivergence('bullish_macd_divergence')).toEqual({ label: 'Bullish MACD divergence', tone: 'positive' });
  });
});
