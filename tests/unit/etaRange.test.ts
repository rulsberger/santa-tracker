import { describe, expect, it } from 'vitest';
import { etaRange, formatEta } from '../../src/eta/eta';

describe('etaRange', () => {
  it('returns a range around the point estimate', () => {
    // 600 m at 1 m/s is 10 minutes
    expect(etaRange(600, 1)).toEqual({ low: 8, high: 13 });
  });

  it('never collapses to a point', () => {
    const r = etaRange(0, 1);
    expect(r.high).toBeGreaterThan(r.low);
  });
});

describe('formatEta', () => {
  it('formats ranges and edges', () => {
    expect(formatEta({ low: 6, high: 9 })).toBe('about 6\u20139 min');
    expect(formatEta({ low: 0, high: 1 })).toBe('less than a minute');
    expect(formatEta({ low: 100, high: 130 })).toBe('over an hour');
  });
});
