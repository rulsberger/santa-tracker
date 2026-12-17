import { describe, expect, it } from 'vitest';
import { Route } from '../../src/eta/route';
import { RouteTracker } from '../../src/eta/tracker';
import { wednesdayRoute } from '../../src/data/routes/wednesday';
import { thursdayRoute } from '../../src/data/routes/thursday';
import { realDriveFixes } from '../../src/demo/realDrive';
import { drive } from '../../tools/sim/simulate';
import type { DriveOptions } from '../../tools/sim/simulate';

/** A police car at about 12 mph with one fix a minute, as an unmanaged Field Maps phone reports. */
const SPARSE: DriveOptions = { speed: 5.4, intervalS: 60, jitter: 4, accuracy: 5 };

const run = (points: typeof wednesdayRoute, opts: DriveOptions) => {
  const route = new Route(points);
  const tracker = new RouteTracker(route, { staleAfterMs: 150_000 });
  let maxError = 0;
  let detours = 0;
  let last = { error: 0 };
  for (const fix of drive(route, opts)) {
    tracker.onFix(fix);
    const snap = tracker.snapshot(fix.arrival);
    if (snap.state === 'detour') detours++;
    last = { error: Math.abs(snap.m - fix.truthM) };
    maxError = Math.max(maxError, last.error);
  }
  return { maxError, detours, finalError: last.error };
};

describe('real Field Maps fixes from a test drive (Wednesday route)', () => {
  it('derives a speed from the fixes when the phone reports 0', () => {
    const tracker = new RouteTracker(new Route(wednesdayRoute), { staleAfterMs: 150_000 });
    for (const { arrival: _arrival, ...fix } of realDriveFixes().slice(0, 4)) tracker.onFix({ ...fix, speed: 0 });
    const speed = tracker.snapshot(realDriveFixes()[3].t).speedMps ?? 0;
    expect(speed).toBeGreaterThan(3);
    expect(speed).toBeLessThan(8);
  });

  it('moves forward along the route on every fix without a detour', () => {
    const tracker = new RouteTracker(new Route(wednesdayRoute), { staleAfterMs: 150_000 });
    let previous = -1;
    for (const { arrival: _arrival, ...fix } of realDriveFixes()) {
      tracker.onFix(fix);
      const snap = tracker.snapshot(fix.t);
      expect(snap.state).toBe('live');
      expect(snap.m).toBeGreaterThanOrEqual(previous);
      previous = snap.m;
    }
    expect(previous).toBeGreaterThan(2300);
    expect(previous).toBeLessThan(2450);
  });
});

describe.each([
  ['Wednesday', wednesdayRoute],
  ['Thursday', thursdayRoute]
])('%s route with one fix a minute', (_name, points) => {
  it.each([1, 2, 3])('follows a clean drive end to end (seed %i)', (seed) => {
    const r = run(points, { ...SPARSE, seed });
    expect(r.maxError).toBeLessThan(40);
    expect(r.detours).toBe(0);
  });

  it('recovers after a 5 minute outage delivered as a burst', () => {
    const r = run(points, { ...SPARSE, dropouts: [{ fromS: 1500, toS: 1800 }] });
    expect(r.maxError).toBeLessThan(40);
  });

  it('re-finds the car after a long excursion', () => {
    const r = run(points, { ...SPARSE, detour: { fromM: 2300, toM: 3500, offset: 120 } });
    expect(r.finalError).toBeLessThan(40);
  });

  it('recovers after a short excursion onto a parallel street', () => {
    const r = run(points, { ...SPARSE, detour: { fromM: 2300, toM: 2700, offset: 100 } });
    expect(r.finalError).toBeLessThan(40);
  });
});

describe('first fix with an expected position', () => {
  const route = new Route(wednesdayRoute);
  const make = (expected: number) =>
    new RouteTracker(route, { startZone: Infinity, staleAfterMs: 150_000, expectedM: () => expected });

  it('takes a mid-route first fix at the pass nearest where Santa should be', () => {
    const t = make(7000);
    t.onFix({ ...route.lonLatAt(7000), t: 1000 });
    expect(t.snapshot(1000).mHigh).toBeCloseTo(7000, -2);
  });

  it('ignores a phone parked on a street the route only reaches much later', () => {
    const t = make(0);
    t.onFix({ ...route.lonLatAt(15645), t: 1000 });
    const s = t.snapshot(1000);
    expect(s.snapped).toBeUndefined();
    expect(s.mHigh).toBe(0);
  });
});
