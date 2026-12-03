import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fadeIn, roundNumber, formatNumber, formatDate } from '../../../src/utils/index';

describe('fadeIn', () => {
  it('sets layer visible to true and kicks off animation', () => {
    const layer = { opacity: 1, visible: false } as any;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    fadeIn(layer);
    expect(layer.visible).toBe(true);
    expect(window.requestAnimationFrame).toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('does not set visible if already true', () => {
    const layer = { opacity: 1, visible: true } as any;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    fadeIn(layer);
    expect(layer.visible).toBe(true);
    vi.restoreAllMocks();
  });
});

describe('roundNumber', () => {
  it('rounds to specified decimal places', () => {
    expect(roundNumber(3.14159, 2)).toBe(3.14);
  });

  it('rounds to 0 decimal places', () => {
    expect(roundNumber(3.7, 0)).toBe(4);
  });
});

describe('formatNumber', () => {
  it('formats large numbers with commas', () => {
    expect(formatNumber(1000000)).toBe('1,000,000');
  });

  it('formats small numbers without commas', () => {
    expect(formatNumber(100)).toBe('100');
  });
});

describe('formatDate', () => {
  it('returns a non-empty string for a valid timestamp', () => {
    const result = formatDate(0);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('formats a known date', () => {
    // Use July 1 2000 UTC — stays in year 2000 regardless of timezone offset
    const result = formatDate(Date.UTC(2000, 6, 1));
    expect(result).toMatch(/2000/);
  });
});
