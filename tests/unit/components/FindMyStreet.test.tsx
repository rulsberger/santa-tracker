import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { demoStops } from '../../../src/demo/demo';
import tracker from '../../../src/stores/tracker';
import { describeStop, FindMyStreet } from '../../../src/components/FindMyStreet';
import type { TrackerSnapshot } from '../../../src/eta/tracker';

const snap = (over: Partial<TrackerSnapshot>): TrackerSnapshot => ({
  state: 'live',
  m: 0,
  mHigh: 0,
  offRoute: false,
  pace: 5,
  ...over
});

describe('describeStop', () => {
  const [alder, , cedar] = demoStops;

  it('gives a range and stops-away count when live', () => {
    const text = describeStop(cedar, demoStops, snap({ mHigh: alder.m + 50 }));
    expect(text).toMatch(/about \d+\u2013\d+ min/);
    expect(text).toContain('2 stops away');
  });

  it('handles passed, at-stop, signal lost and not started', () => {
    expect(describeStop(alder, demoStops, snap({ mHigh: alder.m + 300 }))).toContain('already passed');
    expect(describeStop(alder, demoStops, snap({ mHigh: alder.m - 50 }))).toContain('right now');
    expect(describeStop(cedar, demoStops, snap({ state: 'signal-lost' }))).toContain('lost');
    expect(describeStop(cedar, demoStops, snap({ state: 'not-started' }))).toContain('stop 3 of 5');
  });
});

describe('FindMyStreet', () => {
  afterEach(() => act(() => tracker.selectStop(undefined)));

  it('selects and deselects a street', () => {
    render(<FindMyStreet stops={demoStops} />);
    const chip = screen.getByRole('button', { name: 'Birch Lane' });
    fireEvent.click(chip);
    expect(tracker.selectedStopId).toBe('birch');
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(chip);
    expect(tracker.selectedStopId).toBeUndefined();
  });
});
