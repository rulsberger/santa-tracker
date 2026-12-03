import type { LonLat } from './geometry';
import type { Route } from './route';

export interface RoutePass {
  mStart: number;
  mEnd: number;
  mClosest: number;
  dMin: number;
}

export type AddressStatus =
  | { kind: 'no-pass'; nearestDistance: number }
  | { kind: 'not-yet'; metersToGo: number; passesRemaining: number }
  | { kind: 'near'; passIndex: number; passes: number }
  | { kind: 'passed' };

export const PASS_RADIUS_M = 100;
export const NEAR_M = 250;
export const PASS_MARGIN_M = 25;

/**
 * Contiguous route intervals within `radius` of a target. Sampled every ~5 m,
 * which is far finer than the radius, so passes are never missed.
 */
export function computePasses(route: Route, target: LonLat, radius = PASS_RADIUS_M): RoutePass[] {
  const p = route.plane.toXY(target);
  const passes: RoutePass[] = [];
  let open: RoutePass | undefined;

  const visit = (m: number, d: number) => {
    if (d <= radius) {
      if (!open) open = { mStart: m, mEnd: m, mClosest: m, dMin: d };
      open.mEnd = m;
      if (d < open.dMin) {
        open.dMin = d;
        open.mClosest = m;
      }
    } else if (open) {
      passes.push(open);
      open = undefined;
    }
  };

  const STEP = 5;
  for (let m = 0; m < route.length; m += STEP) {
    const q = route.pointAt(m);
    visit(m, Math.hypot(q.x - p.x, q.y - p.y));
  }
  const end = route.pointAt(route.length);
  visit(route.length, Math.hypot(end.x - p.x, end.y - p.y));
  if (open) passes.push(open);
  return passes;
}

export function distanceToRoute(route: Route, target: LonLat): number {
  return route.nearest(route.plane.toXY(target))?.distance ?? Infinity;
}

export function addressStatus(route: Route, passes: RoutePass[], target: LonLat, mHigh: number): AddressStatus {
  if (passes.length === 0) {
    return { kind: 'no-pass', nearestDistance: distanceToRoute(route, target) };
  }
  const first = passes[0];
  const last = passes[passes.length - 1];

  if (mHigh > last.mEnd + PASS_MARGIN_M) return { kind: 'passed' };

  const active = passes.findIndex((p) => mHigh >= p.mStart - NEAR_M && mHigh <= p.mEnd + PASS_MARGIN_M);
  if (active >= 0) return { kind: 'near', passIndex: active, passes: passes.length };

  const next = passes.find((p) => mHigh < p.mStart - NEAR_M) ?? first;
  return {
    kind: 'not-yet',
    metersToGo: Math.max(0, next.mClosest - mHigh),
    passesRemaining: passes.filter((p) => mHigh < p.mStart - NEAR_M).length
  };
}
