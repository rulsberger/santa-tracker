import { describe, expect, it, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { upcomingList } from '../../src/eta/upcoming';
import type { StreetRun } from '../../src/eta/streets';
import { SCHEDULE } from '../../src/data/schedule';
import { ASSUMED_PACE_MPS } from '../../src/eta/constants';
import type { TrackerSnapshot } from '../../src/eta/tracker';
import { Countdown } from '../../src/components/Countdown';

const { north } = SCHEDULE.nights;
const MIN = 60_000;
const runs: StreetRun[] = Array.from({ length: 12 }, (_, i) => ({
  id: `r${i}`,
  street: `Street ${i}`,
  startM: i * 200,
  endM: (i + 1) * 200
}));
const snap = (mHigh: number): TrackerSnapshot => ({
  state: 'live',
  m: mHigh,
  mHigh,
  offRoute: false,
  pace: ASSUMED_PACE_MPS,
  lastFixT: north.startMs + 10 * MIN
});
const ctx = (mHigh?: number) => ({
  nowMs: north.startMs + 10 * MIN,
  startMs: north.startMs,
  kind: 'measured' as const,
  snapshot: mHigh === undefined ? undefined : snap(mHigh)
});

describe('upcomingList', () => {
  it('shows the first streets before the start', () => {
    const list = upcomingList(runs, { ...ctx(), nowMs: north.startMs - MIN, kind: 'estimated' });
    expect(list.rows.map((r) => r.run.id)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4']);
    expect(list.hiddenAfter).toBe(7);
  });

  it('shows as many upcoming streets as `ahead` asks for', () => {
    const list = upcomingList(runs, ctx(650), { ahead: 2 });
    expect(list.rows.map((r) => r.run.id)).toEqual(['r3', 'r4', 'r5']);
  });

  it('windows the current street and the next five, leaving passed ones out', () => {
    const list = upcomingList(runs, ctx(650));
    expect(list.rows.map((r) => `${r.run.id}:${r.status}`)).toEqual([
      'r3:current',
      'r4:upcoming',
      'r5:upcoming',
      'r6:upcoming',
      'r7:upcoming',
      'r8:upcoming'
    ]);
    expect(list.hiddenBefore).toBe(3);
    expect(list.hiddenAfter).toBe(3);
  });

  it('keeps the pinned address street with its own estimate', () => {
    const list = upcomingList(runs, ctx(100), { pinnedM: 2300 });
    const pinned = list.rows.find((r) => r.pinned);
    expect(pinned?.run.id).toBe('r11');
  });

  it('lists everything when expanded', () => {
    expect(upcomingList(runs, ctx(100), { expanded: true }).rows).toHaveLength(12);
  });
});

describe('Countdown', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the time until the first start and the clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(north.startMs - 2 * 60 * MIN);
    const { getByTestId } = render(<Countdown />);
    expect(getByTestId('countdown').textContent).toMatch(/Starts in 2h 0m · Now 3:30 PM PST/);
  });

  it('shows only the clock once the event is over', () => {
    vi.useFakeTimers();
    vi.setSystemTime(SCHEDULE.nights.south.startMs + 5 * 60 * MIN);
    const { getByTestId } = render(<Countdown />);
    expect(getByTestId('countdown').textContent).toMatch(/^Now /);
  });
});
