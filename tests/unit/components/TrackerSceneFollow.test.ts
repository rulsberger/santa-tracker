import { describe, it, expect, vi } from 'vitest';

vi.mock('@arcgis/core/Camera', () => ({ default: class Camera {} }));
vi.mock('../../../src/stores/glide', () => ({ smoothedSleigh: vi.fn(() => ({ lon: 0, lat: 0 })) }));
vi.mock('@arcgis/core/core/reactiveUtils', () => ({ watch: () => ({ remove: () => undefined }) }));
vi.mock('@arcgis/core/geometry/Point', () => ({ default: class Point {} }));
vi.mock('@arcgis/core/geometry/SpatialReference', () => ({ default: { WGS84: {} } }));
vi.mock('../../../src/components/TrackerMap/layers', () => ({
  routeHeading: vi.fn(() => 0),
  santaModelRequested: () => false
}));

import {
  alongHeading,
  easeGround,
  easeHeading,
  startFollow,
  unwrapHeading
} from '../../../src/components/TrackerScene/follow';
import state from '../../../src/stores/state';
import tracker from '../../../src/stores/tracker';
import type { TrackerSnapshot } from '../../../src/eta/tracker';
import type { Route } from '../../../src/eta/route';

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

describe('easeHeading', () => {
  it('moves part of the way the short way round', () => {
    const next = easeHeading(350, 10, 500);
    expect(next).toBeGreaterThan(350);
    expect(next).toBeLessThan(370);
  });

  it('does not move without elapsed time', () => {
    expect(easeHeading(40, 90, 0)).toBe(40);
  });
});

describe('easeGround', () => {
  it('moves part of the way toward the new ground and settles there', () => {
    const next = easeGround(100, 120, 500);
    expect(next).toBeGreaterThan(100);
    expect(next).toBeLessThan(120);
    expect(easeGround(100, 120, 60_000)).toBeCloseTo(120);
  });

  it('holds still when no time has passed', () => {
    expect(easeGround(100, 120, 0)).toBe(100);
  });
});

describe('alongHeading', () => {
  it('is positive for a point ahead and negative for one behind', () => {
    // 0.001 degrees of latitude is about 111 m.
    expect(alongHeading({ lon: 0, lat: 0 }, { lon: 0, lat: 0.001 }, 0)).toBeCloseTo(111.3, 0);
    expect(alongHeading({ lon: 0, lat: 0 }, { lon: 0, lat: 0.001 }, 180)).toBeCloseTo(-111.3, 0);
  });

  it('ignores sideways offsets', () => {
    expect(alongHeading({ lon: 0, lat: 0 }, { lon: 0.001, lat: 0 }, 0)).toBeCloseTo(0, 6);
  });
});

describe('startFollow', () => {
  it('flies in once when follow starts, not again at every tracker update', () => {
    const goTo = vi.fn(() => new Promise(() => undefined));
    const handle = { remove: () => undefined };
    const view = {
      ready: true,
      camera: { heading: 0, position: { latitude: 0, longitude: 0, z: 100 } },
      goTo,
      on: () => handle
    } as unknown as __esri.SceneView;
    const route = { lonLatAt: () => ({ lon: 0, lat: 0 }) } as unknown as Route;
    const setSnapshot = (m: number) =>
      (tracker as unknown as { setSnapshot: (s: TrackerSnapshot) => void }).setSnapshot({
        m,
        mHigh: m,
        snapped: { lon: 0, lat: 0 }
      } as TrackerSnapshot);
    setSnapshot(0);
    state.setFollowSanta(true);
    const stop = startFollow(view, () => route);
    expect(goTo).toHaveBeenCalledTimes(1);
    for (let m = 60; m <= 300; m += 60) setSnapshot(m);
    expect(goTo).toHaveBeenCalledTimes(1);
    stop();
    state.setFollowSanta(false);
  });
});
