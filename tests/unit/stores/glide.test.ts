import { describe, it, expect, vi } from 'vitest';

const snapshot: { snapped: { lon: number; lat: number }; m: number } = { snapped: { lon: 0, lat: 0 }, m: 0 };
// An L-shaped route: 100 m east, then 100 m north, so a straight lon/lat glide would cut the corner.
const route = {
  lonLatAt: (m: number) => (m <= 100 ? { lon: m, lat: 0 } : { lon: 100, lat: m - 100 })
};
vi.mock('../../../src/stores/tracker', () => ({
  default: {
    get snapshot() {
      return snapshot;
    },
    get route() {
      return route;
    }
  }
}));

import { Glide, smoothedSleigh } from '../../../src/stores/glide';
import state from '../../../src/stores/state';

describe('smoothedSleigh', () => {
  it('holds still while Santa is paused and resumes afterwards', () => {
    snapshot.m = 0;
    state.setSantaPaused(true);
    const held = smoothedSleigh(0);
    snapshot.m = 20;
    expect(smoothedSleigh(1000)).toEqual(held);
    expect(smoothedSleigh(5000)).toEqual(held);
    state.setSantaPaused(false);
    expect(smoothedSleigh(9000)?.lon).toBeCloseTo(20);
  });

  it('follows the route through a bend instead of cutting the corner', () => {
    state.setSantaPaused(false);
    // Far-apart chainages jump, which clears whatever the earlier test left behind.
    snapshot.m = 2000;
    smoothedSleigh(20_000);
    snapshot.m = 80;
    smoothedSleigh(30_000);
    snapshot.m = 120;
    smoothedSleigh(31_000);
    // Halfway through the glide Santa is at chainage 100: on the corner, not on the chord between the two points.
    expect(smoothedSleigh(31_500)).toEqual({ lon: 100, lat: 0 });
  });
});

describe('Glide', () => {
  it('shows the first chainage immediately', () => {
    const g = new Glide();
    g.push(50, 0);
    expect(g.at(0)).toBe(50);
  });

  it('moves steadily toward a new chainage over the update interval', () => {
    const g = new Glide();
    g.push(0, 0);
    g.push(20, 1000);
    expect(g.at(1000)).toBeCloseTo(0);
    expect(g.at(1500)).toBeCloseTo(10);
    expect(g.at(2000)).toBeCloseTo(20);
    expect(g.at(5000)).toBeCloseTo(20);
  });

  it('continues from where it is when a new chainage arrives mid-glide', () => {
    const g = new Glide();
    g.push(0, 0);
    g.push(20, 1000);
    g.push(40, 1500);
    expect(g.at(1500)).toBeCloseTo(10);
  });

  it('jumps instead of gliding across large gaps', () => {
    const g = new Glide();
    g.push(0, 0);
    g.push(2000, 1000);
    expect(g.at(1000)).toBe(2000);
  });

  it('clears when there is no position', () => {
    const g = new Glide();
    g.push(0, 0);
    g.push(undefined, 10);
    expect(g.at(20)).toBeUndefined();
  });
});

describe('Glide dead reckoning', () => {
  const motion = (fixT: number, speed = 5, ageMs = 0, maxM = 10_000) => ({ fixT, speed, ageMs, maxM });

  it('keeps moving at the reported speed after reaching the fix', () => {
    const g = new Glide();
    g.push(0, 0, motion(1));
    g.push(100, 10_000, motion(2));
    expect(g.at(20_000)).toBeCloseTo(100 + 5 * 10, 0);
    expect(g.at(30_000)).toBeCloseTo(100 + 5 * 20, 0);
  });

  it('stops advancing after the extrapolation window and never passes the route end', () => {
    const g = new Glide();
    g.push(100, 0, motion(1, 5, 0, 400));
    expect(g.at(70_000)).toBe(400);
    const h = new Glide();
    h.push(100, 0, motion(1, 5, 0, 10_000));
    expect(h.at(70_000)).toBeCloseTo(100 + 5 * 70, 0);
    expect(h.at(200_000)).toBeCloseTo(100 + 5 * 70, 0);
  });

  it('does not advance at zero speed', () => {
    const g = new Glide();
    g.push(100, 0, motion(1, 0));
    expect(g.at(30_000)).toBe(100);
  });

  it('holds instead of moving backward when the next fix lands behind the drawn position', () => {
    const g = new Glide();
    g.push(0, 0, motion(1));
    // Dead reckoning has drawn the sleigh 150 m on after 30 s; the next fix says only 100 m.
    const drawn = g.at(30_000)!;
    g.push(100, 30_000, motion(2));
    expect(g.at(30_000)).toBeCloseTo(drawn);
    expect(g.at(35_000)).toBeCloseTo(drawn);
    let prev = 0;
    for (let t = 30_000; t <= 60_000; t += 1000) {
      const m = g.at(t)!;
      expect(m).toBeGreaterThanOrEqual(prev);
      prev = m;
    }
  });

  it('counts the age the fix already had when first seen', () => {
    const g = new Glide();
    g.push(100, 0, motion(1, 5, 20_000));
    expect(g.at(0)).toBeCloseTo(100 + 5 * 20, 0);
  });
});
