import { describe, it, expect, vi } from 'vitest';

const snapshot: { snapped: { lon: number; lat: number } } = { snapped: { lon: 0, lat: 0 } };
vi.mock('../../../src/stores/tracker', () => ({
  default: {
    get snapshot() {
      return snapshot;
    }
  }
}));

import { Glide, smoothedSleigh } from '../../../src/stores/glide';
import state from '../../../src/stores/state';

describe('smoothedSleigh', () => {
  it('holds still while Santa is paused and resumes afterwards', () => {
    snapshot.snapped = { lon: 0, lat: 0 };
    state.setSantaPaused(true);
    const held = smoothedSleigh(0);
    snapshot.snapped = { lon: 0.0002, lat: 0 };
    expect(smoothedSleigh(1000)).toEqual(held);
    expect(smoothedSleigh(5000)).toEqual(held);
    state.setSantaPaused(false);
    expect(smoothedSleigh(9000)?.lon).toBeCloseTo(0.0002);
  });
});

describe('Glide', () => {
  it('shows the first position immediately', () => {
    const g = new Glide();
    g.push({ lon: -122.5, lat: 47.2 }, 0);
    expect(g.at(0)).toEqual({ lon: -122.5, lat: 47.2 });
  });

  it('moves steadily toward a new position over the update interval', () => {
    const g = new Glide();
    g.push({ lon: 0, lat: 0 }, 0);
    g.push({ lon: 0.0002, lat: 0 }, 1000);
    expect(g.at(1000)?.lon).toBeCloseTo(0);
    expect(g.at(1500)?.lon).toBeCloseTo(0.0001);
    expect(g.at(2000)?.lon).toBeCloseTo(0.0002);
    expect(g.at(5000)?.lon).toBeCloseTo(0.0002);
  });

  it('continues from where it is when a new position arrives mid-glide', () => {
    const g = new Glide();
    g.push({ lon: 0, lat: 0 }, 0);
    g.push({ lon: 0.0002, lat: 0 }, 1000);
    g.push({ lon: 0.0004, lat: 0 }, 1500);
    expect(g.at(1500)?.lon).toBeCloseTo(0.0001);
  });

  it('jumps instead of gliding across large gaps', () => {
    const g = new Glide();
    g.push({ lon: 0, lat: 0 }, 0);
    g.push({ lon: 1, lat: 1 }, 1000);
    expect(g.at(1000)).toEqual({ lon: 1, lat: 1 });
  });

  it('clears when there is no position', () => {
    const g = new Glide();
    g.push({ lon: 0, lat: 0 }, 0);
    g.push(undefined, 10);
    expect(g.at(20)).toBeUndefined();
  });
});
