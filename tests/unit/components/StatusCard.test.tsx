import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { formatDistance, nextStop, StatusCard, STATE_LABEL } from '../../../src/components/StatusCard';
import tracker from '../../../src/stores/tracker';
import { MockSource } from '../../../src/source/mock';
import { drive, routeFromXY } from '../../../tools/sim/simulate';

const stops = [
  { id: 'a', label: 'Alder Court', m: 100 },
  { id: 'b', label: 'Birch Lane', m: 400 }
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

  it('finds the first stop ahead of the sleigh', () => {
    expect(nextStop(stops, 0)?.id).toBe('a');
    expect(nextStop(stops, 150)?.id).toBe('b');
    expect(nextStop(stops, 500)).toBeUndefined();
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
      const { getByText } = render(<StatusCard stops={stops} routeLength={route.length} />);

      tracker.start(route, source, () => source.virtualNow());
      expect(tracker.snapshot?.state).toBe('not-started');

      vi.advanceTimersByTime(5_000);
      expect(tracker.snapshot?.state).toBe('live');
      expect(tracker.snapshot!.mHigh).toBeGreaterThan(100);
      expect(getByText(/% of the route completed/)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
