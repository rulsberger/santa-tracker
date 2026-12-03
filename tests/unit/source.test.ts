import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteTracker } from '../../src/eta/tracker';
import { MockSource } from '../../src/source/mock';
import { PollingSource } from '../../src/source/polling';
import type { SourceStatus } from '../../src/source/types';
import { drive, routeFromXY } from '../../tools/sim/simulate';

const route = routeFromXY([
  { x: 0, y: 0 },
  { x: 500, y: 0 },
  { x: 500, y: 400 }
]);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('MockSource', () => {
  it('delivers earlier fixes as history, then the rest live without repeats', () => {
    const fixes = drive(route, { jitter: 1 });
    const mid = fixes[20].arrival;
    const src = new MockSource(fixes, { startAt: mid, speed: 10, tickMs: 1000 });
    const batches: { n: number; kind: string }[] = [];
    const seen = new Set<number>();
    src.start({
      onFixes: (f, kind) => {
        batches.push({ n: f.length, kind });
        for (const x of f) {
          expect(seen.has(x.t)).toBe(false);
          seen.add(x.t);
        }
      },
      onStatus: () => {}
    });
    expect(batches[0].kind).toBe('history');
    expect(batches[0].n).toBe(21);
    vi.advanceTimersByTime(60_000);
    src.stop();
    expect(seen.size).toBe(fixes.length);
    expect(batches.slice(1).every((b) => b.kind === 'live')).toBe(true);
  });

  it('drives the tracker to the finish', () => {
    const fixes = drive(route, { jitter: 2 });
    const tracker = new RouteTracker(route);
    const src = new MockSource(fixes, { speed: 20 });
    src.start({ onFixes: (f) => f.forEach((x) => tracker.onFix(x)), onStatus: () => {} });
    vi.advanceTimersByTime(300_000);
    src.stop();
    expect(tracker.snapshot(src.virtualNow()).state).toBe('finished');
  });

  it('delivers a dropout backlog together with original timestamps', () => {
    const fixes = drive(route, { speed: 3, dropouts: [{ fromS: 100, toS: 300 }] });
    const src = new MockSource(fixes, { speed: 10 });
    const live: number[][] = [];
    src.start({ onFixes: (f, k) => k === 'live' && live.push(f.map((x) => x.t)), onStatus: () => {} });
    vi.advanceTimersByTime(120_000);
    src.stop();
    const burst = live.find((b) => b.length > 10);
    expect(burst).toBeDefined();
    expect(burst![0]).toBeLessThan(fixes[0].t + 300_000);
  });
});

describe('PollingSource', () => {
  const fix = (t: number) => ({ t, lon: 0, lat: 0 });
  const setup = (overrides: Partial<ConstructorParameters<typeof PollingSource>[0]> = {}) => {
    const statuses: SourceStatus[] = [];
    const batches: { kind: string; n: number }[] = [];
    const fetchHistory = vi.fn(async () => ({ fixes: [fix(1), fix(2)], cursor: 2 }));
    const fetchSince = vi.fn(async (c: unknown) => ({ fixes: [fix(Number(c) + 1)], cursor: Number(c) + 1 }));
    const hidden = { value: false };
    const listeners: (() => void)[] = [];
    const src = new PollingSource({
      fetchHistory,
      fetchSince,
      jitterMs: 0,
      random: () => 0.5,
      isHidden: () => hidden.value,
      onVisibilityChange: (cb) => {
        listeners.push(cb);
        return () => {};
      },
      ...overrides
    });
    src.start({
      onFixes: (f, kind) => batches.push({ kind, n: f.length }),
      onStatus: (s) => statuses.push(s)
    });
    return { src, statuses, batches, fetchHistory, fetchSince, hidden, listeners };
  };

  it('loads history once, then polls with the cursor', async () => {
    const t = setup();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.batches[0]).toEqual({ kind: 'history', n: 2 });
    await vi.advanceTimersByTimeAsync(12_000);
    expect(t.fetchSince).toHaveBeenLastCalledWith(2);
    await vi.advanceTimersByTimeAsync(12_000);
    expect(t.fetchSince).toHaveBeenLastCalledWith(3);
    expect(t.fetchHistory).toHaveBeenCalledTimes(1);
    t.src.stop();
  });

  it('backs off exponentially on errors, capped, and reports reconnecting', async () => {
    const fetchHistory = vi.fn(async () => ({ fixes: [], cursor: 0 }));
    const fetchSince = vi.fn().mockRejectedValue(new Error('down'));
    const t = setup({ fetchHistory, fetchSince });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(12_000);
    expect(fetchSince).toHaveBeenCalledTimes(1);
    expect(t.statuses.at(-1)).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(12_000);
    expect(fetchSince).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(24_000);
    expect(fetchSince).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(48_000);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchSince.mock.calls.length).toBeLessThanOrEqual(6);
    t.src.stop();
  });

  it('slows when hidden and catches up immediately when visible again', async () => {
    const t = setup();
    await vi.advanceTimersByTimeAsync(0);
    t.hidden.value = true;
    await vi.advanceTimersByTimeAsync(12_000);
    const afterHide = t.fetchSince.mock.calls.length;
    await vi.advanceTimersByTimeAsync(40_000);
    expect(t.fetchSince.mock.calls.length).toBeLessThanOrEqual(afterHide + 1);
    t.hidden.value = false;
    t.listeners.forEach((cb) => cb());
    await vi.advanceTimersByTimeAsync(0);
    expect(t.fetchSince.mock.calls.length).toBeGreaterThan(afterHide);
    t.src.stop();
  });

  it('stops polling after stop()', async () => {
    const t = setup();
    await vi.advanceTimersByTimeAsync(0);
    t.src.stop();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(t.fetchSince).not.toHaveBeenCalled();
  });
});
