import type { LonLat, XY } from './geometry';
import type { Route, RouteProjection } from './route';

/** How far from the expected chainage a first fix may land: this much plus this share of the expected chainage. */
const EXPECTED_TOLERANCE_M = 1500;
const EXPECTED_TOLERANCE_SHARE = 0.5;

export interface Fix {
  /** Fix time, epoch ms (device timestamp, not arrival time). */
  t: number;
  lon: number;
  lat: number;
  /** Horizontal accuracy in metres. */
  acc?: number;
  /** Device-reported ground speed in m/s, when the source knows it. */
  speed?: number;
}

export interface TrackerOptions {
  /** How far behind the current chainage a snap may land (metres). */
  backAllow: number;
  /** Minimum forward window (metres). */
  fwdMin: number;
  /** Maximum plausible vehicle speed (m/s). */
  vMax: number;
  /** Weight of the continuity penalty in the snap cost. */
  lambda: number;
  /** Off-route threshold = max(offRouteMin, offRouteAccFactor * accuracy). */
  offRouteMin: number;
  offRouteAccFactor: number;
  /** Consecutive off-route fixes before the detour state. */
  offRouteCount: number;
  /** Fixes worse than this are used for liveness only. */
  maxAccuracy: number;
  /** Backward moves up to max(jitterMin, acc) are treated as jitter. */
  jitterMin: number;
  /** Consecutive behind fixes needed to accept a real reversal. */
  reverseConfirm: number;
  /** First fix must be within this chainage of the route start. */
  startZone: number;
  /** No fix for this long means signal lost (ms). */
  staleAfterMs: number;
  /** Within this distance of the end for finishHoldMs means finished. */
  finishDistance: number;
  finishHoldMs: number;
  /** Pace window (ms). */
  paceWindowMs: number;
  /** Pace floor (m/s) so later ETA maths never divides by zero. */
  paceFloor: number;
  /**
   * Where Santa should be at time t (metres). Where the route passes the same spot more than once, the first fix
   * takes the pass nearest this, so a fix at the start is not mistaken for a later pass of the same street.
   */
  expectedM?: (t: number) => number;
}

export const DEFAULT_OPTIONS: TrackerOptions = {
  backAllow: 40,
  fwdMin: 150,
  vMax: 15,
  lambda: 0.3,
  offRouteMin: 35,
  offRouteAccFactor: 2.5,
  offRouteCount: 3,
  maxAccuracy: 50,
  jitterMin: 15,
  reverseConfirm: 3,
  startZone: 150,
  staleAfterMs: 90_000,
  finishDistance: 40,
  finishHoldMs: 60_000,
  paceWindowMs: 20 * 60_000,
  paceFloor: 0.4
};

export type TrackerState = 'not-started' | 'live' | 'signal-lost' | 'detour' | 'finished';

export interface TrackerSnapshot {
  state: TrackerState;
  /** Current snapped chainage (can dip on a confirmed reversal). */
  m: number;
  /** Furthest confirmed chainage; never decreases. */
  mHigh: number;
  /** Raw position of the newest accepted fix. */
  lastFix?: LonLat;
  lastFixT?: number;
  /** Snapped position for the sleigh marker; undefined before the first fix. */
  snapped?: LonLat;
  offRoute: boolean;
  /** Rolling pace in m/s, floored. */
  pace: number;
  /** Speed (m/s) reported with the fix that last moved the sleigh; undefined when the source does not report one. */
  speedMps?: number;
  /** Time of the fix that last moved the sleigh (epoch ms), for dead reckoning from that fix. */
  anchorT?: number;
}

interface PaceSample {
  t: number;
  m: number;
}

/** Reported speeds at or below this (m/s) are treated as missing, since Field Maps often sends 0 while moving. */
const MIN_REPORTED_SPEED = 0.5;

/**
 * Pure, deterministic route-progress tracker. Feed fixes in time order with
 * onFix(); replaying a night's points rebuilds the same state as live updates.
 */
export class RouteTracker {
  private readonly opts: TrackerOptions;
  private initialised = false;
  private m = 0;
  private mHigh = 0;
  private lastT = -Infinity;
  private lastGoodT = 0;
  private curSpeed?: number;
  private goodSpeed?: number;
  private lastFix?: LonLat;
  private lastFixT?: number;
  private snapped?: LonLat;
  private offCount = 0;
  private behindCount = 0;
  private pending?: { t: number; cands: RouteProjection[] };
  private finishedSince?: number;
  private samples: PaceSample[] = [];

  constructor(
    readonly route: Route,
    options: Partial<TrackerOptions> = {}
  ) {
    this.opts = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * The first accepted position: the nearest pass to where Santa should be when told (and within a plausible distance
   * of it, so a phone parked on a street the route reaches much later is ignored), else the nearest in the start zone.
   */
  private firstSnap(p: XY, t: number, offDist: number): RouteProjection | undefined {
    const expectedM = this.opts.expectedM;
    if (!expectedM || this.opts.startZone !== Infinity) return this.route.nearest(p, 0, this.opts.startZone);
    const expected = expectedM(t);
    const tolerance = EXPECTED_TOLERANCE_M + EXPECTED_TOLERANCE_SHARE * expected;
    let best: RouteProjection | undefined;
    for (const c of this.route.candidates(p, 0, this.route.length)) {
      if (c.distance > offDist || Math.abs(c.m - expected) > tolerance) continue;
      if (!best || Math.abs(c.m - expected) < Math.abs(best.m - expected)) best = c;
    }
    return best;
  }

  /** Returns false when the fix was ignored (out of order or duplicate). */
  onFix(fix: Fix): boolean {
    if (fix.t <= this.lastT) return false;
    this.lastT = fix.t;
    this.lastFix = { lon: fix.lon, lat: fix.lat };
    this.lastFixT = fix.t;
    this.curSpeed = fix.speed;

    const acc = fix.acc ?? 0;
    if (acc > this.opts.maxAccuracy) return true;

    const p = this.route.plane.toXY(fix);
    const offDist = Math.max(this.opts.offRouteMin, this.opts.offRouteAccFactor * acc);

    if (!this.initialised) {
      const start = this.firstSnap(p, fix.t, offDist);
      if (start && start.distance <= offDist) {
        this.accept(start, fix.t);
        this.initialised = true;
      } else {
        this.offCount++;
      }
      return true;
    }

    const wasLost = this.lost;
    const snap = wasLost ? this.reacquire(p, fix.t, offDist) : this.snap(p, fix.t);
    if (!snap || snap.distance > offDist) {
      this.offCount++;
      return true;
    }
    this.offCount = 0;
    this.pending = undefined;
    if (wasLost) this.accept(snap, fix.t);
    else this.advance(snap, acc, fix.t);
    return true;
  }

  private get lost(): boolean {
    return this.offCount >= this.opts.offRouteCount;
  }

  /**
   * After a detour the forward window can pick the wrong pass of a street the route drives twice, so a single fix
   * is not trusted. Two consecutive fixes must lie on the route in driving order, within what the vehicle could
   * have travelled, and the pair nearest the furthest point reached wins. Sparse feeds need this most.
   */
  private reacquire(p: { x: number; y: number }, t: number, offDist: number): RouteProjection | undefined {
    const reach = (this.opts.vMax * (t - this.lastGoodT)) / 1000 + 30;
    const cands = this.route
      .candidates(p, 0, this.route.length)
      .filter((c) => c.distance <= offDist && c.m >= this.m - this.opts.backAllow && c.m <= this.mHigh + reach);
    const prev = this.pending;
    this.pending = { t, cands };
    if (!prev) return undefined;
    const between = this.opts.vMax * ((t - prev.t) / 1000) + 30;
    let best: RouteProjection | undefined;
    let bestCost = Infinity;
    for (const c of cands) {
      for (const q of prev.cands) {
        const gap = c.m - q.m;
        if (gap < 0 || gap > between) continue;
        const cost = c.distance + q.distance + this.opts.lambda * Math.abs(c.m - this.mHigh);
        if (cost < bestCost) {
          bestCost = cost;
          best = c;
        }
      }
    }
    return best;
  }

  private snap(p: { x: number; y: number }, t: number): RouteProjection | undefined {
    const dt = Math.max(0, (t - this.lastGoodT) / 1000);
    const expected = this.m + Math.min(this.currentPace(t), this.opts.vMax) * dt;
    const from = this.m - this.opts.backAllow;
    const to = this.m + Math.max(this.opts.fwdMin, this.opts.vMax * dt) + 30;
    let best: RouteProjection | undefined;
    let bestCost = Infinity;
    for (const c of this.route.candidates(p, from, to)) {
      if (c.m < from || c.m > to) continue;
      const cost = c.distance + this.opts.lambda * Math.abs(c.m - expected);
      if (cost < bestCost) {
        bestCost = cost;
        best = c;
      }
    }
    return best;
  }

  private advance(snap: RouteProjection, acc: number, t: number): void {
    if (snap.m >= this.m) {
      this.behindCount = 0;
      this.accept(snap, t);
      return;
    }
    if (this.m - snap.m <= Math.max(this.opts.jitterMin, acc)) {
      this.behindCount = 0;
      this.lastGoodT = t;
      this.goodSpeed = this.curSpeed;
      return;
    }
    this.behindCount++;
    if (this.behindCount >= this.opts.reverseConfirm) {
      this.behindCount = 0;
      this.accept(snap, t);
    }
  }

  /** The reported speed, or the speed between this fix and the last accepted one when the phone reports none (often 0). */
  private speedFor(m: number, t: number, prev?: PaceSample): number | undefined {
    if (this.curSpeed !== undefined && this.curSpeed > MIN_REPORTED_SPEED) return this.curSpeed;
    if (!prev || t <= prev.t || m < prev.m) return this.curSpeed;
    return Math.min(this.opts.vMax, (m - prev.m) / ((t - prev.t) / 1000));
  }

  private accept(snap: RouteProjection, t: number): void {
    const prev = this.samples[this.samples.length - 1];
    this.m = snap.m;
    this.mHigh = Math.max(this.mHigh, snap.m);
    this.lastGoodT = t;
    this.goodSpeed = this.speedFor(snap.m, t, prev);
    this.snapped = this.route.plane.toLonLat(snap.point);
    this.samples.push({ t, m: this.mHigh });
    const cutoff = t - this.opts.paceWindowMs;
    while (this.samples.length > 2 && this.samples[1].t < cutoff) this.samples.shift();

    if (this.mHigh >= this.route.length - this.opts.finishDistance) {
      this.finishedSince ??= t;
    } else {
      this.finishedSince = undefined;
    }
  }

  /** Progress over the rolling window including dwell time, floored. */
  private currentPace(_now: number): number {
    if (this.samples.length < 2) return 0;
    const first = this.samples[0];
    const last = this.samples[this.samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt <= 0) return 0;
    return Math.max(0, (last.m - first.m) / dt);
  }

  snapshot(now: number): TrackerSnapshot {
    const offRoute = this.offCount >= this.opts.offRouteCount;
    let state: TrackerState;
    if (this.lastFixT === undefined) state = 'not-started';
    else if (
      this.finishedSince !== undefined &&
      Math.max(this.lastT, now) - this.finishedSince >= this.opts.finishHoldMs
    )
      state = 'finished';
    else if (now - this.lastFixT > this.opts.staleAfterMs) state = 'signal-lost';
    else if (offRoute) state = 'detour';
    else state = 'live';

    return {
      state,
      m: this.m,
      mHigh: this.mHigh,
      lastFix: this.lastFix,
      lastFixT: this.lastFixT,
      snapped: this.snapped,
      offRoute,
      pace: Math.max(this.opts.paceFloor, this.currentPace(now)),
      speedMps: this.goodSpeed,
      anchorT: this.goodSpeed === undefined ? undefined : this.lastGoodT
    };
  }
}
