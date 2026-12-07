import { describe, it, expect, vi } from 'vitest';

vi.mock('@arcgis/core/geometry/Point', () => ({ default: class Point {} }));
vi.mock('../../../src/components/TrackerMap/layers', () => ({ routeHeading: vi.fn() }));

import { unwrapHeading } from '../../../src/components/TrackerScene/follow';

describe('unwrapHeading', () => {
  it('returns the target when it is already nearby', () => {
    expect(unwrapHeading(90, 100)).toBe(100);
    expect(unwrapHeading(100, 90)).toBe(90);
  });

  it('turns the short way across north instead of spinning around', () => {
    expect(unwrapHeading(350, 10)).toBe(370);
    expect(unwrapHeading(10, 350)).toBe(-10);
  });

  it('stays continuous after several wraps', () => {
    expect(unwrapHeading(725, 10)).toBe(730);
  });
});
