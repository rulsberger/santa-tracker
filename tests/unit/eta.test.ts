import { describe, expect, it } from 'vitest';
import { Route } from '../../src/eta/route';
import { RouteTracker } from '../../src/eta/tracker';
import { addressStatus, computePasses } from '../../src/eta/status';
import { drive, FIRCREST, routeFromXY } from '../../tools/sim/simulate';

/**
 * Main street east, a cul-de-sac spur (out and back), a loop, then back west
 * along the first street: exercises spurs and repeated passes.
 */
const route = routeFromXY([
  { x: 0, y: 0 },
  { x: 600, y: 0 },
  { x: 600, y: 100 },
  { x: 600, y: 0 },
  { x: 1200, y: 0 },
  { x: 1200, y: 300 },
  { x: 900, y: 300 },
  { x: 900, y: 0 },
  { x: 300, y: 0 }
]);

function run(fixes: ReturnType<typeof drive>, opts?: Partial<ConstructorParameters<typeof RouteTracker>[1]>) {
  const tracker = new RouteTracker(route, opts);
  const highs: number[] = [];
  for (const f of fixes) {
    tracker.onFix(f);
    highs.push(tracker.snapshot(f.arrival).mHigh);
  }
  return { tracker, highs };
}

describe('Route', () => {
  it('computes chainage and interpolates points', () => {
    const r = new Route([FIRCREST, { lon: FIRCREST.lon + 0.001, lat: FIRCREST.lat }]);
    expect(r.length).toBeGreaterThan(70);
    const mid = r.lonLatAt(r.length / 2);
    expect(mid.lon).toBeCloseTo(FIRCREST.lon + 0.0005, 6);
  });

  it('rejects degenerate routes', () => {
    expect(() => new Route([FIRCREST])).toThrow();
  });
});

describe('RouteTracker', () => {
  it('follows a clean drive with jitter to the finish without regressing', () => {
    const fixes = drive(route, { jitter: 5, seed: 7 });
    const { tracker, highs } = run(fixes);
    for (let i = 1; i < highs.length; i++) expect(highs[i]).toBeGreaterThanOrEqual(highs[i - 1]);
    const last = fixes[fixes.length - 1];
    expect(tracker.snapshot(last.arrival + 61_000).state).toBe('finished');
    expect(tracker.snapshot(last.arrival).mHigh).toBeGreaterThan(route.length - 40);
  });

  it('picks the right pass on spurs and repeated streets', () => {
    const fixes = drive(route, { jitter: 5, seed: 3 });
    const tracker = new RouteTracker(route);
    let worst = 0;
    for (const f of fixes) {
      tracker.onFix(f);
      worst = Math.max(worst, Math.abs(tracker.snapshot(f.t).m - f.truthM));
    }
    expect(worst).toBeLessThan(40);
  });

  it('does not advance during dwell and keeps a pace floor', () => {
    const fixes = drive(route, { dwells: [{ atM: 300, seconds: 900 }], jitter: 3 });
    const tracker = new RouteTracker(route);
    const during: number[] = [];
    for (const f of fixes) {
      tracker.onFix(f);
      if (f.truthM >= 300 && f.truthM < 304 && f.t > fixes[0].t + 60_000) {
        during.push(tracker.snapshot(f.t).mHigh);
      }
    }
    expect(Math.max(...during) - Math.min(...during)).toBeLessThan(25);
    expect(tracker.snapshot(fixes[0].t + 400_000).pace).toBeGreaterThanOrEqual(0.4);
  });

  it('recovers from a dropout backlog burst to the same final state', () => {
    const base = run(drive(route, { jitter: 4, seed: 5 })).tracker.snapshot(0);
    const burst = run(drive(route, { jitter: 4, seed: 5, dropouts: [{ fromS: 200, toS: 420 }] })).tracker.snapshot(0);
    expect(Math.abs(burst.mHigh - base.mHigh)).toBeLessThan(30);
  });

  it('goes signal-lost after the stale threshold and recovers', () => {
    const fixes = drive(route, { jitter: 2 });
    const tracker = new RouteTracker(route);
    for (const f of fixes.slice(0, 30)) tracker.onFix(f);
    const at = fixes[29].t;
    expect(tracker.snapshot(at + 30_000).state).toBe('live');
    expect(tracker.snapshot(at + 120_000).state).toBe('signal-lost');
    tracker.onFix(fixes[30]);
    expect(tracker.snapshot(fixes[30].t).state).toBe('live');
  });

  it('flags a mid-route detour, freezes progress, then rejoins', () => {
    const fixes = drive(route, { detour: { fromM: 900, toM: 1100, offset: 150 }, jitter: 2 });
    const tracker = new RouteTracker(route);
    let sawDetour = false;
    let highAtDetour = 0;
    for (const f of fixes) {
      tracker.onFix(f);
      const s = tracker.snapshot(f.t);
      if (s.state === 'detour') {
        if (!sawDetour) highAtDetour = s.mHigh;
        sawDetour = true;
        expect(s.mHigh).toBeLessThan(1100);
      }
    }
    expect(sawDetour).toBe(true);
    expect(highAtDetour).toBeGreaterThan(850);
    const end = tracker.snapshot(fixes[fixes.length - 1].t);
    expect(end.state).not.toBe('detour');
    expect(end.mHigh).toBeGreaterThan(route.length - 100);
  });

  it('ignores out-of-order fixes and poor-accuracy fixes for progress', () => {
    const fixes = drive(route);
    const tracker = new RouteTracker(route);
    for (const f of fixes.slice(0, 10)) tracker.onFix(f);
    const before = tracker.snapshot(fixes[9].t).mHigh;
    expect(tracker.onFix(fixes[5])).toBe(false);
    tracker.onFix({ ...fixes[11], acc: 200, lon: fixes[11].lon + 0.01 });
    const after = tracker.snapshot(fixes[11].t);
    expect(after.mHigh).toBe(before);
    expect(after.state).toBe('live');
  });

  it('treats small backwards GPS jitter as no movement', () => {
    const fixes = drive(route, { jitter: 0 });
    const tracker = new RouteTracker(route);
    for (const f of fixes.slice(0, 12)) tracker.onFix(f);
    const s = tracker.snapshot(fixes[11].t);
    const back = route.lonLatAt(s.m - 10);
    tracker.onFix({ t: fixes[11].t + 1000, lon: back.lon, lat: back.lat, acc: 5 });
    expect(tracker.snapshot(fixes[11].t + 1000).m).toBeCloseTo(s.m, 5);
  });

  it('starts as not-started with no fixes', () => {
    expect(new RouteTracker(route).snapshot(Date.now()).state).toBe('not-started');
  });
});

describe('addressStatus', () => {
  const onSpur = route.plane.toLonLat({ x: 620, y: 90 });
  const onRepeat = route.plane.toLonLat({ x: 450, y: 20 });
  const farAway = route.plane.toLonLat({ x: 500, y: 2000 });

  it('reports no pass for an address far from the route', () => {
    const passes = computePasses(route, farAway);
    expect(passes).toHaveLength(0);
    expect(addressStatus(route, passes, farAway, 0).kind).toBe('no-pass');
  });

  it('finds two passes for a street driven twice and waits for the last', () => {
    const passes = computePasses(route, onRepeat);
    expect(passes.length).toBe(2);
    const between = (passes[0].mEnd + passes[1].mStart) / 2;
    expect(addressStatus(route, passes, onRepeat, 10).kind).toBe('not-yet');
    expect(addressStatus(route, passes, onRepeat, passes[0].mClosest).kind).toBe('near');
    expect(addressStatus(route, passes, onRepeat, between).kind).toBe('not-yet');
    expect(addressStatus(route, passes, onRepeat, passes[1].mEnd + 50).kind).toBe('passed');
  });

  it('handles a cul-de-sac address', () => {
    const passes = computePasses(route, onSpur);
    expect(passes.length).toBeGreaterThanOrEqual(1);
    const s = addressStatus(route, passes, onSpur, 0);
    expect(s.kind).toBe('not-yet');
    if (s.kind === 'not-yet') expect(s.metersToGo).toBeGreaterThan(300);
    expect(addressStatus(route, passes, onSpur, route.length).kind).toBe('passed');
  });
});

describe('RouteTracker with measured fixes', () => {
  it('reports the speed of the fix that last moved the sleigh', () => {
    const t = new RouteTracker(route);
    t.onFix({ ...route.lonLatAt(10), t: 0, speed: 5 });
    t.onFix({ ...route.lonLatAt(300), t: 60_000, speed: 5.4 });
    expect(t.snapshot(60_000)).toMatchObject({ speedMps: 5.4, anchorT: 60_000 });
  });

  it('has no speed when the source reports none', () => {
    const t = new RouteTracker(route);
    t.onFix({ ...route.lonLatAt(10), t: 0 });
    expect(t.snapshot(0).speedMps).toBeUndefined();
  });

  it('can start mid-route with an unbounded start zone, and not by default', () => {
    const mid = { ...route.lonLatAt(1450), t: 0 };
    const open = new RouteTracker(route, { startZone: Infinity });
    open.onFix(mid);
    expect(open.snapshot(0).mHigh).toBeGreaterThan(1000);
    const strict = new RouteTracker(route);
    strict.onFix(mid);
    expect(strict.snapshot(0).mHigh).toBe(0);
  });

  it('is signal lost only after the configured silence', () => {
    const t = new RouteTracker(route, { staleAfterMs: 150_000 });
    t.onFix({ ...route.lonLatAt(10), t: 0 });
    expect(t.snapshot(120_000).state).toBe('live');
    expect(t.snapshot(160_000).state).toBe('signal-lost');
  });
});
