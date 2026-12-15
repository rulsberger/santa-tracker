import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { formatAge, formatDistance, nextStreet, StatusCard, STATE_LABEL } from '../../../src/components/StatusCard';
import tracker from '../../../src/stores/tracker';
import { MockSource } from '../../../src/source/mock';
import { drive, routeFromXY } from '../../../tools/sim/simulate';

const runs = [
  { id: 'run-0', street: 'Alder Court', startM: 100, endM: 300 },
  { id: 'run-1', street: 'Birch Lane', startM: 400, endM: 600 }
];
const route = routeFromXY([
  { x: 0, y: 0 },
  { x: 600, y: 0 }
]);

describe('StatusCard helpers', () => {
  it('formats short distances in feet and longer ones in miles', () => {
    expect(formatDistance(30)).toBe('100 ft');
    expect(formatDistance(1609)).toBe('1.0 mi');
  });

  it('finds the first street ahead of the sleigh', () => {
    expect(nextStreet(runs, 0)?.id).toBe('run-0');
    expect(nextStreet(runs, 150)?.id).toBe('run-1');
    expect(nextStreet(runs, 500)).toBeUndefined();
  });

  it('labels every tracker state', () => {
    expect(STATE_LABEL.live).toBe('LIVE');
    expect(Object.keys(STATE_LABEL)).toHaveLength(5);
  });
});

describe('TrackerStore + StatusCard', () => {
  afterEach(() => tracker.stop());

  it('goes from not-started to live as the mock source delivers fixes', () => {
    vi.useFakeTimers();
    try {
      const fixes = drive(route, { speed: 6 });
      const source = new MockSource(fixes, { speed: 10, tickMs: 1000, startAt: fixes[0].arrival - 1000 });
      const { getByText } = render(<StatusCard routeLength={route.length} />);

      tracker.start(route, source, () => source.virtualNow());
      expect(tracker.snapshot?.state).toBe('not-started');

      vi.advanceTimersByTime(5_000);
      expect(tracker.snapshot?.state).toBe('live');
      expect(tracker.snapshot!.mHigh).toBeGreaterThan(100);
      expect(getByText(/% done/)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('formatAge', () => {
  it('says how long ago in seconds, minutes or hours', () => {
    expect(formatAge(40_000)).toBe('40 s ago');
    expect(formatAge(5 * 60_000)).toBe('5 min ago');
    expect(formatAge(3 * 3_600_000)).toBe('3 h ago');
  });
});
