import tracker from './tracker';
import state from './state';
import type { LonLat } from '../eta/geometry';
import type { Route } from '../eta/route';
import { now as clockNow } from '../eta/clock';
import { DEFAULT_OPTIONS } from '../eta/tracker';

/** Chainages that differ by more than this (meters) are shown as a jump instead of a glide. */
const JUMP_M = 500;
const MIN_GLIDE_MS = 1000;
const MAX_GLIDE_MS = 20_000;
/** Dead reckoning stops this long after the fix it started from. */
export const MAX_EXTRAPOLATE_MS = 70_000;

/** What a measured fix says about where the sleigh is heading, so the glide can keep it moving until the next fix. */
export interface Motion {
  /** Identifies the fix; a new value restarts the dead reckoning. */
  fixT: number;
  /** Speed along the route, m/s. */
  speed: number;
  /** How old the fix already was when first seen, ms. */
  ageMs: number;
  /** Route length; the drawn position never passes it. */
  maxM: number;
}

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
  private motion?: Motion;

  /**
   * Feeds the newest snapped chainage (or undefined when there is none). With motion, the sleigh keeps advancing at
   * that speed after reaching it, holds instead of going backward when a fix lands behind where it was drawn, and
   * stops advancing after MAX_EXTRAPOLATE_MS.
   */
  push(next: number | undefined, now: number, motion?: Motion) {
    if (next === undefined) {
      this.from = this.to = undefined;
      this.motion = undefined;
      return;
    }
    if (this.to === next && this.motion?.fixT === motion?.fixT) return;
    const here = this.at(now);
    const far = here === undefined || Math.abs(here - next) > JUMP_M;
    this.duration =
      this.to !== undefined ? Math.min(MAX_GLIDE_MS, Math.max(MIN_GLIDE_MS, now - this.startedAt)) : MIN_GLIDE_MS;
    // With nothing drawn yet (or after a jump) there is no earlier position to glide from, so a first fix shows at once.
    if (far) this.duration = 0;
    this.from = far ? next : here;
    this.to = next;
    this.motion = motion;
    this.startedAt = now;
  }

  /** The chainage to draw at `now` (a monotonic millisecond clock). */
  at(now: number): number | undefined {
    if (this.from === undefined || this.to === undefined) return this.to;
    const f = this.duration <= 0 ? 1 : Math.min(1, Math.max(0, (now - this.startedAt) / this.duration));
    const m = this.motion;
    if (!m) return this.from + (this.to - this.from) * f;
    const reckoned = Math.min(MAX_EXTRAPOLATE_MS, m.ageMs + Math.max(0, now - this.startedAt));
    const target = Math.min(m.maxM, this.to + (m.speed * reckoned) / 1000);
    return target < this.from ? this.from : this.from + (target - this.from) * f;
  }
}

const glide = new Glide();
let glideRoute: Route | undefined;
let held: LonLat | undefined;

/** The smoothed sleigh's chainage at `now`, so things that follow the sleigh (like his facing) turn with the drawn position. */
export const smoothedM = (now: number): number | undefined => (tracker.route ? glide.at(now) : undefined);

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
  const speed = snap?.speedMps;
  const motion =
    route && speed !== undefined && snap.anchorT !== undefined
      ? {
          fixT: snap.anchorT,
          speed: Math.min(speed, DEFAULT_OPTIONS.vMax),
          ageMs: Math.max(0, clockNow() - snap.anchorT),
          maxM: route.length
        }
      : undefined;
  glide.push(snap?.snapped && route ? snap.m : undefined, now, motion);
  const at = () => {
    const m = glide.at(now);
    return m === undefined || !route ? undefined : route.lonLatAt(m);
  };
  if (state.santaPaused) return (held ??= at());
  held = undefined;
  return at();
};
