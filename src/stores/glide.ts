import tracker from './tracker';
import state from './state';
import type { LonLat } from '../eta/geometry';

/** Positions that differ by more than this (meters, roughly) are shown as a jump instead of a glide. */
const JUMP_DEG = 0.004;
const MIN_GLIDE_MS = 1000;
const MAX_GLIDE_MS = 20_000;

/**
 * Turns the tracker's stepwise sleigh positions into a continuous path. Each new position is reached by the time the
 * next one is expected (one update interval later), so the sleigh and the follow camera move every frame instead of
 * hopping once per update. Asking for a position never mutates anything outside this object.
 */
export class Glide {
  private from?: LonLat;
  private to?: LonLat;
  private startedAt = 0;
  private duration = MIN_GLIDE_MS;

  /** Feeds the newest snapped position (or undefined when there is none). */
  push(next: LonLat | undefined, now: number) {
    if (!next) {
      this.from = this.to = undefined;
      return;
    }
    if (this.to && this.to.lon === next.lon && this.to.lat === next.lat) return;
    const here = this.at(now);
    const far = !here || Math.abs(here.lon - next.lon) + Math.abs(here.lat - next.lat) > JUMP_DEG;
    this.duration = this.to ? Math.min(MAX_GLIDE_MS, Math.max(MIN_GLIDE_MS, now - this.startedAt)) : MIN_GLIDE_MS;
    this.from = far ? next : here;
    this.to = next;
    this.startedAt = now;
  }

  /** The position to draw at `now` (a monotonic millisecond clock). */
  at(now: number): LonLat | undefined {
    if (!this.from || !this.to) return this.to;
    const f = Math.min(1, Math.max(0, (now - this.startedAt) / this.duration));
    return {
      lon: this.from.lon + (this.to.lon - this.from.lon) * f,
      lat: this.from.lat + (this.to.lat - this.from.lat) * f
    };
  }
}

const glide = new Glide();
let held: LonLat | undefined;

/** The tracker's sleigh position smoothed for drawing at `now` (performance.now()); frozen while Santa is paused. */
export const smoothedSleigh = (now: number): LonLat | undefined => {
  glide.push(tracker.snapshot?.snapped, now);
  if (state.santaPaused) return (held ??= glide.at(now));
  held = undefined;
  return glide.at(now);
};
