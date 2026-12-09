import { describe, expect, it } from 'vitest';
import { SCHEDULE } from '../../src/data/schedule';
import { countdownTickMs, currentPhase, formatCountdown } from '../../src/eta/phase';
import { streetRuns } from '../../src/eta/streets';
import { arrivalWindow, blendedPace, estimateAt, formatWindow, windowWidthMin } from '../../src/eta/arrival';
import { ASSUMED_PACE_MPS } from '../../src/eta/constants';
import type { TrackerSnapshot } from '../../src/eta/tracker';

const { north, south } = SCHEDULE.nights;
const MIN = 60_000;
const HOUR = 60 * MIN;

describe('schedule', () => {
  it('derives display strings from the ISO start in Pacific time', () => {
    expect(north.date).toBe('Wednesday, Dec 16');
    expect(south.date).toBe('Thursday, Dec 17');
    expect(north.startTime).toBe('5:30 pm');
  });
});

describe('currentPhase', () => {
  it('is before the first night', () => {
    expect(currentPhase(north.startMs - 9 * 24 * HOUR)).toEqual({ phase: 'before', nightId: 'north' });
  });

  it('is live from the start until three hours later', () => {
    expect(currentPhase(north.startMs)).toEqual({ phase: 'live', nightId: 'north' });
    expect(currentPhase(north.startMs + 3 * HOUR - 1).phase).toBe('live');
  });

  it('is between once a night ends and before the next starts', () => {
    expect(currentPhase(north.startMs + 4 * HOUR)).toEqual({ phase: 'between', nightId: 'south' });
  });

  it('ends a night early when its route finished', () => {
    expect(currentPhase(north.startMs + HOUR, { north: true })).toEqual({ phase: 'between', nightId: 'south' });
  });

  it('is after the last night', () => {
    expect(currentPhase(south.startMs + 4 * HOUR)).toEqual({ phase: 'after' });
  });
});

describe('countdown', () => {
  it('uses days and hours far away, then hours and minutes, then minutes and seconds', () => {
    expect(formatCountdown(9 * 24 * HOUR + 18 * HOUR)).toBe('9d 18h');
    expect(formatCountdown(2 * HOUR + 14 * MIN)).toBe('2h 14m');
    expect(formatCountdown(4 * MIN + 5000)).toBe('4m 05s');
  });

  it('ticks every second only in the last 10 minutes', () => {
    expect(countdownTickMs(4 * MIN)).toBe(1000);
    expect(countdownTickMs(2 * HOUR)).toBe(30_000);
    expect(countdownTickMs(3 * 24 * HOUR)).toBe(60_000);
  });
});

describe('streetRuns', () => {
  const seg = (street: string, startM: number, endM: number, i: number) => ({ id: `s${i}`, street, startM, endM });

  it('merges consecutive segments on one street', () => {
    const runs = streetRuns([seg('Elm', 0, 60, 0), seg('Elm', 60, 200, 1), seg('Oak', 200, 500, 2)]);
    expect(runs.map((r) => [r.street, r.startM, r.endM])).toEqual([
      ['Elm', 0, 200],
      ['Oak', 200, 500]
    ]);
  });

  it('keeps a street visited twice as two runs', () => {
    const runs = streetRuns([seg('Elm', 0, 300, 0), seg('Oak', 300, 600, 1), seg('Elm', 600, 900, 2)]);
    expect(runs.map((r) => r.street)).toEqual(['Elm', 'Oak', 'Elm']);
  });

  it('folds a short run into the previous run, or the next for the first', () => {
    const mid = streetRuns([seg('Elm', 0, 300, 0), seg('Alley', 300, 350, 1), seg('Oak', 350, 700, 2)]);
    expect(mid.map((r) => [r.street, r.endM])).toEqual([
      ['Elm', 350],
      ['Oak', 700]
    ]);
    const first = streetRuns([seg('Alley', 0, 40, 0), seg('Oak', 40, 400, 1)]);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ street: 'Oak', startM: 0 });
  });

  it('folds a long run with no street name into its neighbour', () => {
    const runs = streetRuns([seg('Elm', 0, 300, 0), seg('', 300, 900, 1), seg('Oak', 900, 1300, 2)]);
    expect(runs.map((r) => [r.street, r.endM])).toEqual([
      ['Elm', 900],
      ['Oak', 1300]
    ]);
  });

  it('keeps a lone short route', () => {
    expect(streetRuns([seg('Elm', 0, 50, 0)])).toHaveLength(1);
  });
});

describe('arrivalWindow', () => {
  const start = north.startMs;
  const at = (hh: number, mm: number) => start + ((hh - 17) * 60 + (mm - 30)) * MIN;

  it('starts early, is 30 minutes wide and rounds to 5 minutes', () => {
    const w = arrivalWindow(at(17, 52), at(17, 0), start, 'estimated');
    expect(formatWindow(w)).toBe('5:40 to 6:10 PM PT');
  });

  it('never starts before the night starts', () => {
    const w = arrivalWindow(at(17, 35), at(17, 0), start, 'estimated');
    expect(w.startMs).toBe(start);
  });

  it('stays 30 minutes while estimated and narrows only with measured data', () => {
    expect(windowWidthMin('estimated', 5)).toBe(30);
    expect(windowWidthMin('measured', 45)).toBe(30);
    expect(windowWidthMin('measured', 25)).toBe(20);
    expect(windowWidthMin('measured', 8)).toBe(10);
  });

  it('shows both halves of the day when the window crosses noon', () => {
    const noon = Date.parse('2026-12-16T12:00:00-08:00');
    expect(formatWindow({ startMs: noon - 15 * MIN, endMs: noon + 15 * MIN })).toBe('11:45 AM to 12:15 PM PT');
  });
});

describe('blendedPace', () => {
  it('starts at the assumed pace and moves to the measured one', () => {
    expect(blendedPace(2, 0)).toBeCloseTo(ASSUMED_PACE_MPS);
    expect(blendedPace(2, 1500)).toBe(2);
    expect(blendedPace(2, 750)).toBeCloseTo((2 + ASSUMED_PACE_MPS) / 2);
  });
});

describe('estimateAt', () => {
  const snap = (over: Partial<TrackerSnapshot>): TrackerSnapshot => ({
    state: 'live',
    m: 1000,
    mHigh: 1000,
    offRoute: false,
    pace: ASSUMED_PACE_MPS,
    lastFixT: north.startMs + 10 * MIN,
    ...over
  });

  it('uses the start time and assumed pace before any fix', () => {
    const e = estimateAt(ASSUMED_PACE_MPS * 600, {
      nowMs: north.startMs - 5 * HOUR,
      startMs: north.startMs,
      kind: 'estimated'
    });
    expect(e.etaMs).toBeCloseTo(north.startMs + 600_000);
    expect(e.text).toMatch(/PT$/);
  });

  it('reports a point behind Santa as passed', () => {
    const ctx = {
      nowMs: north.startMs + 10 * MIN,
      startMs: north.startMs,
      kind: 'measured' as const,
      snapshot: snap({})
    };
    const e = estimateAt(1000 - ASSUMED_PACE_MPS * 20 * 60, ctx);
    expect(e.status).toBe('passed');
    expect(e.text).toBe('Passed about 20 min ago');
  });

  it('says due any time now when Santa is at the point', () => {
    const ctx = {
      nowMs: north.startMs + 10 * MIN,
      startMs: north.startMs,
      kind: 'measured' as const,
      snapshot: snap({})
    };
    expect(estimateAt(1000, ctx).status).toBe('due');
  });

  it('uses minutes when within an hour and the distance along the route', () => {
    const ctx = {
      nowMs: north.startMs + 10 * MIN,
      startMs: north.startMs,
      kind: 'estimated' as const,
      snapshot: snap({})
    };
    const e = estimateAt(1000 + ASSUMED_PACE_MPS * 20 * 60, ctx);
    expect(e.text).toMatch(/^In about \d+\u2013\d+ min$/);
  });

  it('withholds numbers when the signal is lost', () => {
    const ctx = {
      nowMs: north.startMs,
      startMs: north.startMs,
      kind: 'measured' as const,
      snapshot: snap({ state: 'signal-lost' })
    };
    const e = estimateAt(5000, ctx);
    expect(e.status).toBe('unavailable');
    expect(e.window).toBeUndefined();
  });
});
