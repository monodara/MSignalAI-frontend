import { formatRelativeTime } from './time';

describe('formatRelativeTime', () => {
  const now = Date.parse('2026-12-08T12:00:00Z');

  it.each([
    ['2026-12-08T11:59:30Z', 'just now'],
    ['2026-12-08T11:48:00Z', '12 min ago'],
    ['2026-12-08T09:00:00Z', '3 h ago'],
    ['2026-12-06T12:00:00Z', '2 d ago'],
  ])('%s is "%s"', (iso, expected) => {
    expect(formatRelativeTime(iso, now)).toBe(expected);
  });

  it('treats future timestamps as just now', () => {
    expect(formatRelativeTime('2026-12-08T12:05:00Z', now)).toBe('just now');
  });

  it('returns an empty string for missing or invalid input', () => {
    expect(formatRelativeTime(undefined, now)).toBe('');
    expect(formatRelativeTime('not a date', now)).toBe('');
  });
});
