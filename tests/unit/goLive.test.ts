import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '../../src/eta/route';
import { EstimatedSource, estimatedChainage } from '../../src/source/estimated';
import { LiveJsonSource, parseFlag } from '../../src/source/goLive';
import { ASSUMED_PACE_MPS } from '../../src/eta/constants';
import state from '../../src/stores/state';

const route = new Route([
  { lon: -122.4, lat: 47.24 },
  { lon: -122.4, lat: 47.26 }
]);

describe('parseFlag', () => {
  it('fails closed', () => {
    expect(parseFlag(null)).toEqual({ live: false });
    expect(parseFlag({ live: 'true' })).toEqual({ live: false });
    expect(parseFlag({})).toEqual({ live: false });
  });

  it('reads the optional corrections and drops bad ones', () => {
    const f = parseFlag({
      live: true,
      startedAt: '2026-12-16T17:35:00-08:00',
      paceMph: 10,
      paused: true,
      positionM: -4
    });
    expect(f).toMatchObject({
      live: true,
      startedAt: Date.parse('2026-12-16T17:35:00-08:00'),
      paceMph: 10,
      paused: true
    });
    expect(f.positionM).toBeUndefined();
    expect(parseFlag({ live: true, startedAt: 'nope', paceMph: 0 })).toMatchObject({
      live: true,
      startedAt: undefined,
      paceMph: undefined
    });
  });
});

describe('estimatedChainage', () => {
  it('moves at the assumed pace from the start and clamps to the route', () => {
    expect(estimatedChainage(route, { startedAt: 0 }, 100_000)).toBeCloseTo(ASSUMED_PACE_MPS * 100);
    expect(estimatedChainage(route, { startedAt: 0 }, 1e12)).toBe(route.length);
  });

  it('uses a corrected pace, a known position and a pause', () => {
    expect(estimatedChainage(route, { startedAt: 0, paceMph: 5 }, 100_000)).toBeCloseTo(0.44704 * 5 * 100);
    expect(estimatedChainage(route, { startedAt: 0, positionM: 500, positionAt: 10_000 }, 20_000)).toBeCloseTo(
      500 + ASSUMED_PACE_MPS * 10
    );
    expect(estimatedChainage(route, { startedAt: 0, positionM: 500, positionAt: 10_000, paused: true }, 99_000)).toBe(
      500
    );
  });
});

describe('EstimatedSource', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('emits nothing before the start, then fixes along the route', () => {
    let t = 0;
    const onFixes = vi.fn();
    const src = new EstimatedSource(route, { startedAt: 60_000 }, () => t);
    src.start({ onFixes, onStatus: vi.fn() });
    expect(onFixes).not.toHaveBeenCalled();
    t = 120_000;
    vi.advanceTimersByTime(5000);
    expect(onFixes).toHaveBeenCalledTimes(1);
    const [[fix]] = onFixes.mock.calls[0];
    expect(fix.t).toBe(120_000);
    expect(fix.lat).toBeGreaterThan(47.24);
    src.stop();
  });
});

describe('LiveJsonSource', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const json = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response;

  it('keeps the last state when a poll fails and polls without caching', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(json({ live: true }))
      .mockRejectedValueOnce(new Error('offline'));
    const flags: boolean[] = [];
    const src = new LiveJsonSource({ url: '/live.json', fetchFn, random: () => 0.5 });
    src.start((f) => flags.push(f.live));
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(61_000);
    expect(flags).toEqual([true, true]);
    expect(fetchFn).toHaveBeenCalledWith('/live.json', { cache: 'no-store' });
    src.stop();
  });

  it('stays not live when it has never loaded', async () => {
    const src = new LiveJsonSource({ fetchFn: vi.fn().mockRejectedValue(new Error('x')), random: () => 0.5 });
    const flags: boolean[] = [];
    src.start((f) => flags.push(f.live));
    await vi.advanceTimersByTimeAsync(0);
    expect(flags).toEqual([false]);
    src.stop();
  });
});

describe('state go-live flag', () => {
  it('turns live mode on and off from the flag when not in demo', () => {
    state.setPositionKind('estimated');
    state.applyGoLiveFlag({ live: true });
    expect(state.liveMode).toBe(true);
    state.applyGoLiveFlag({ live: false });
    expect(state.liveMode).toBe(false);
  });

  it('shows the live view for a measured feed only while a signal is arriving', () => {
    state.setPositionKind('measured');
    state.applyGoLiveFlag({ live: true });
    expect(state.liveMode).toBe(false);
    state.setSignal(true);
    expect(state.liveMode).toBe(true);
    state.setSignal(false);
    expect(state.liveMode).toBe(false);
    state.applyGoLiveFlag({ live: false });
    state.setPositionKind('estimated');
  });

  it('ignores the flag during the demo replay', () => {
    state.setPositionKind('demo');
    state.applyGoLiveFlag({ live: false });
    state.setPositionKind('estimated');
  });
});
