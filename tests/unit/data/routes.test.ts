import { describe, expect, it } from 'vitest';
import { Route } from '../../../src/eta/route';
import { wednesdayRoute } from '../../../src/data/routes/wednesday';
import { thursdayRoute } from '../../../src/data/routes/thursday';

describe.each([
  ['Wednesday', wednesdayRoute],
  ['Thursday', thursdayRoute]
])('digitized %s route', (_name, route) => {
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
