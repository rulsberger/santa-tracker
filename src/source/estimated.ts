import type { Route } from '../eta/route';
import type { Fix } from '../eta/tracker';
import { ASSUMED_MPH, mphToMps } from '../eta/constants';
import { now as clockNow } from '../eta/clock';
import type { PositionSource, SourceHandlers } from './types';

const EMIT_MS = 5000;

export interface EstimateParams {
  /** When the sleigh left the start of the route (epoch ms). */
  startedAt: number;
  /** Assumed pace in mph. */
  paceMph?: number;
  /** Freezes the sleigh where it is. */
  paused?: boolean;
  /** Overrides the clock estimate with a known chainage (metres), counted from `positionAt`. */
  positionM?: number;
  positionAt?: number;
}

/** Position along the route implied by the clock: the pace times the time since the start, clamped to the route. */
export const estimatedChainage = (route: Route, params: EstimateParams, at: number): number => {
  const mps = mphToMps(params.paceMph ?? ASSUMED_MPH);
  const [m0, t0] = params.positionM !== undefined ? [params.positionM, params.positionAt ?? at] : [0, params.startedAt];
  const elapsed = Math.max(0, (params.paused ? (params.positionAt ?? t0) : at) - t0);
  return Math.min(route.length, Math.max(0, m0 + mps * (elapsed / 1000)));
};

/** Feeds synthesized fixes placed by the clock, until real positions exist. Tagged `estimated` so the UI says so. */
export class EstimatedSource implements PositionSource {
  readonly kind = 'estimated' as const;
  private params: EstimateParams;
  private handlers?: SourceHandlers;
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly route: Route,
    params: EstimateParams,
    private readonly now: () => number = clockNow
  ) {
    this.params = params;
  }

  /** Applies a correction from the go-live flag; the next fix carries it. */
  update(params: EstimateParams): void {
    this.params = params;
    this.emit();
  }

  start(handlers: SourceHandlers): void {
    this.stop();
    this.handlers = handlers;
    handlers.onStatus('live');
    this.emit('history');
    this.timer = setInterval(() => this.emit(), EMIT_MS);
  }

  stop(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    this.handlers = undefined;
  }

  private emit(kind: 'history' | 'live' = 'live'): void {
    if (!this.handlers) return;
    const t = this.now();
    if (t < this.params.startedAt) return;
    const { lon, lat } = this.route.lonLatAt(estimatedChainage(this.route, this.params, t));
    const fix: Fix = { t, lon, lat };
    this.handlers.onFixes([fix], kind);
  }
}
