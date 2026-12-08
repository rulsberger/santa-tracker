import { ASSUMED_PACE_MPS, PACE_TRUST_M, WINDOW_EARLY_SHARE, WINDOW_MIN, WINDOW_ROUND_MIN } from './constants';
import { formatTime } from '../data/schedule';
import type { TrackerSnapshot } from './tracker';

const MINUTE = 60_000;

/** Whether positions come from real fixes or from the clock estimate. */
export type PositionKind = 'estimated' | 'measured';

export interface ArrivalWindow {
  startMs: number;
  endMs: number;
}

/** Pace to use: the assumed pace at first, moving to the measured one as real distance accumulates. */
export const blendedPace = (measuredMps: number, coveredM: number, assumedMps = ASSUMED_PACE_MPS): number => {
  const w = Math.min(1, Math.max(0, coveredM / PACE_TRUST_M));
  return w * measuredMps + (1 - w) * assumedMps;
};

const roundToStep = (ms: number): number => {
  const step = WINDOW_ROUND_MIN * MINUTE;
  return Math.round(ms / step) * step;
};

/** Window width in minutes: fixed while estimated; narrows with measured data as Santa gets close. */
export const windowWidthMin = (kind: PositionKind, minutesAway: number): number => {
  if (kind === 'estimated') return WINDOW_MIN;
  if (minutesAway <= 10) return 10;
  if (minutesAway <= 30) return 20;
  return WINDOW_MIN;
};

/** A window that starts a third of its width before the estimate, rounded to 5 minutes, never before the start. */
export const arrivalWindow = (etaMs: number, nowMs: number, startMs: number, kind: PositionKind): ArrivalWindow => {
  const width = windowWidthMin(kind, (etaMs - nowMs) / MINUTE) * MINUTE;
  const start = Math.max(startMs, roundToStep(etaMs - width * WINDOW_EARLY_SHARE));
  return { startMs: start, endMs: start + width };
};

/** "5:40 to 6:10 PM PT"; the first time repeats its PM/AM only when the two differ. */
export const formatWindow = ({ startMs, endMs }: ArrivalWindow): string => {
  const a = formatTime(startMs);
  const b = formatTime(endMs);
  const sameHalf = a.slice(-2) === b.slice(-2);
  return `${sameHalf ? a.slice(0, -3) : a} to ${b} PT`;
};

export interface EtaContext {
  nowMs: number;
  /** When the night starts (or, for the demo, when its replay starts). */
  startMs: number;
  kind: PositionKind;
  /** The tracker's latest state; undefined before any fix. */
  snapshot?: TrackerSnapshot;
  /** Pace to assume without real data (m/s). */
  assumedPace?: number;
}

export type EstimateStatus = 'passed' | 'due' | 'upcoming' | 'unavailable';

export interface Estimate {
  status: EstimateStatus;
  text: string;
  etaMs?: number;
  window?: ArrivalWindow;
}

/** Santa's progress along the route and the time it refers to, from the tracker or the schedule. */
const reference = (ctx: EtaContext) => {
  const snap = ctx.snapshot;
  const assumed = ctx.assumedPace ?? ASSUMED_PACE_MPS;
  if (snap && snap.lastFixT !== undefined && (snap.state === 'live' || snap.state === 'finished')) {
    const pace = ctx.kind === 'measured' ? blendedPace(snap.pace, snap.mHigh, assumed) : assumed;
    return { m: snap.mHigh, t: snap.lastFixT, pace };
  }
  return { m: 0, t: ctx.startMs, pace: assumed };
};

/** Whether the state means estimates should not be shown. */
export const isUnreliable = (snap?: TrackerSnapshot): boolean =>
  snap?.state === 'signal-lost' || snap?.state === 'detour';

/**
 * Estimate for a point `m` metres along the route. A point behind Santa gets a time in the past, so the same math
 * gives "passed about N minutes ago".
 */
export const estimateAt = (m: number, ctx: EtaContext): Estimate => {
  if (isUnreliable(ctx.snapshot)) {
    const text =
      ctx.snapshot!.state === 'signal-lost' ? "Waiting for Santa's signal" : 'Santa will be back on the route soon';
    return { status: 'unavailable', text };
  }

  const ref = reference(ctx);
  const etaMs = ref.t + ((m - ref.m) / ref.pace) * 1000;
  const minutesAway = (etaMs - ctx.nowMs) / MINUTE;

  if (minutesAway < -2) {
    return { status: 'passed', etaMs, text: `Passed about ${Math.round(-minutesAway)} min ago` };
  }
  const window = arrivalWindow(etaMs, ctx.nowMs, ctx.startMs, ctx.kind);
  if (minutesAway <= 5 && ctx.nowMs >= window.startMs && ctx.nowMs <= window.endMs) {
    return { status: 'due', etaMs, window, text: 'Due any time now' };
  }
  if (minutesAway <= 60) {
    const lo = Math.max(0, Math.round((window.startMs - ctx.nowMs) / MINUTE));
    const hi = Math.max(lo + 1, Math.round((window.endMs - ctx.nowMs) / MINUTE));
    return { status: 'upcoming', etaMs, window, text: `In about ${lo}\u2013${hi} min` };
  }
  return { status: 'upcoming', etaMs, window, text: formatWindow(window) };
};
