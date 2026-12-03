import { describe, expect, it } from 'vitest';
import { bearing } from '../../src/components/TrackerMap/layers';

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
