import { describe, expect, it } from 'vitest';
import { Route } from '../../../src/eta/route';
import { wednesdayRoute } from '../../../src/data/routes/wednesday';

describe('digitized Wednesday route', () => {
  it('builds a Route with a plausible length', () => {
    expect(new Route(wednesdayRoute).length).toBeGreaterThan(10_000);
  });

  it('stays inside Fircrest', () => {
    for (const { lon, lat } of wednesdayRoute) {
      expect(lon).toBeGreaterThan(-122.53);
      expect(lon).toBeLessThan(-122.503);
      expect(lat).toBeGreaterThan(47.215);
      expect(lat).toBeLessThan(47.245);
    }
  });
});
