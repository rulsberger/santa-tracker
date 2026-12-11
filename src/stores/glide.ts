import tracker from './tracker';
import state from './state';
import type { LonLat } from '../eta/geometry';
import type { Route } from '../eta/route';

/** Chainages that differ by more than this (meters) are shown as a jump instead of a glide. */
const JUMP_M = 500;
const MIN_GLIDE_MS = 1000;
const MAX_GLIDE_MS = 20_000;

/**
 * Turns the tracker's stepwise sleigh chainage into a continuous one. Each new chainage is reached by the time the
 * next one is expected (one update interval later), so the sleigh and the follow camera move every frame instead of
 * hopping once per update. Working in distance along the route (not lon/lat) keeps the glide on the road through
 * bends and straight-line joins instead of cutting across corners. Asking for a value never mutates anything outside
 * this object.
 */
export class Glide {
  private from?: number;
  private to?: number;
  private startedAt = 0;
  private duration = MIN_GLIDE_MS;

  /** Feeds the newest snapped chainage (or undefined when there is none). */
  push(next: number | undefined, now: number) {
    if (next === undefined) {
      this.from = this.to = undefined;
      return;
    }
    if (this.to === next) return;
    const here = this.at(now);
    const far = here === undefined || Math.abs(here - next) > JUMP_M;
    this.duration =
      this.to !== undefined ? Math.min(MAX_GLIDE_MS, Math.max(MIN_GLIDE_MS, now - this.startedAt)) : MIN_GLIDE_MS;
    this.from = far ? next : here;
    this.to = next;
    this.startedAt = now;
  }

  /** The chainage to draw at `now` (a monotonic millisecond clock). */
  at(now: number): number | undefined {
    if (this.from === undefined || this.to === undefined) return this.to;
    const f = Math.min(1, Math.max(0, (now - this.startedAt) / this.duration));
    return this.from + (this.to - this.from) * f;
  }
}

const glide = new Glide();
let glideRoute: Route | undefined;
let held: LonLat | undefined;

/** The baked ground elevation under the smoothed sleigh at `now`, or undefined when pinned or not baked. */
export const smoothedGround = (now: number): number | undefined => {
  if (new URLSearchParams(location.search).has('at')) return undefined;
  const route = tracker.route;
  const m = route && !state.santaPaused ? glide.at(now) : undefined;
  return m === undefined ? undefined : route?.groundAt(m);
};

/** The tracker's sleigh position smoothed for drawing at `now` (performance.now()); frozen while Santa is paused. */
export const smoothedSleigh = (now: number): LonLat | undefined => {
  const pin = new URLSearchParams(location.search).get('at')?.split(',').map(Number);
  if (pin && pin.length === 2 && pin.every(Number.isFinite)) return { lon: pin[0], lat: pin[1] };
  const snap = tracker.snapshot;
  const route = tracker.route;
  if (route !== glideRoute) {
    glideRoute = route;
    glide.push(undefined, now);
  }
  glide.push(snap?.snapped && route ? snap.m : undefined, now);
  const at = () => {
    const m = glide.at(now);
    return m === undefined || !route ? undefined : route.lonLatAt(m);
  };
  if (state.santaPaused) return (held ??= at());
  held = undefined;
  return at();
};
