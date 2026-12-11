import { describe, expect, it } from 'vitest';
import { Route } from '../../../src/eta/route';
import { wednesdayRoute, wednesdaySegments } from '../../../src/data/routes/wednesday';
import { thursdayRoute, thursdaySegments } from '../../../src/data/routes/thursday';
import { wednesdayGround } from '../../../src/data/routes/wednesday.ground';
import { thursdayGround } from '../../../src/data/routes/thursday.ground';

describe.each([
  ['Wednesday', wednesdayRoute, wednesdaySegments],
  ['Thursday', thursdayRoute, thursdaySegments]
])('digitized %s route', (_name, route, segments) => {
  it('has contiguous segments that cover the whole route', () => {
    const length = new Route(route).length;
    expect(segments[0].startM).toBe(0);
    segments.slice(1).forEach((s, i) => expect(s.startM).toBe(segments[i].endM));
    expect(Math.abs(segments[segments.length - 1].endM - length)).toBeLessThan(1);
    expect(new Set(segments.map((s) => s.id)).size).toBe(segments.length);
  });

  it('builds a Route with a plausible length', () => {
    expect(new Route(route).length).toBeGreaterThan(10_000);
  });

  it('stays inside Fircrest', () => {
    for (const { lon, lat } of route) {
      expect(lon).toBeGreaterThan(-122.53);
      expect(lon).toBeLessThan(-122.503);
      expect(lat).toBeGreaterThan(47.205);
      expect(lat).toBeLessThan(47.245);
    }
  });
});
