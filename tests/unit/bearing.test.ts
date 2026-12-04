import { describe, expect, it } from 'vitest';
import { bearing, segmentStatusAt } from '../../src/components/TrackerMap/layers';

describe('bearing', () => {
  const origin = { lon: -122.52, lat: 47.22 };

  it('is 0 heading north and 90 heading east', () => {
    expect(bearing(origin, { lon: origin.lon, lat: origin.lat + 0.01 })).toBeCloseTo(0, 1);
    expect(bearing(origin, { lon: origin.lon + 0.01, lat: origin.lat })).toBeCloseTo(90, 0);
  });

  it('is 180 heading south and 270 heading west', () => {
    expect(bearing(origin, { lon: origin.lon, lat: origin.lat - 0.01 })).toBeCloseTo(180, 1);
    expect(bearing(origin, { lon: origin.lon - 0.01, lat: origin.lat })).toBeCloseTo(270, 0);
  });
});

describe('segmentStatusAt', () => {
  const seg = { id: 'x', street: 'A', startM: 100, endM: 200 };

  it('is upcoming before, current inside and visited after the segment', () => {
    expect(segmentStatusAt(seg, 50)).toBe('upcoming');
    expect(segmentStatusAt(seg, 150)).toBe('current');
    expect(segmentStatusAt(seg, 200)).toBe('visited');
  });

  it('is visited at the true route end when the rounded endM sits just beyond it', () => {
    expect(segmentStatusAt({ ...seg, endM: 200.04 }, 200)).toBe('visited');
    expect(segmentStatusAt({ ...seg, endM: 200.4 }, 200)).toBe('current');
  });
});
