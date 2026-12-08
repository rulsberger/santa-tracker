import type { LonLat } from '../eta/geometry';
import type { Route } from '../eta/route';
import { SCHEDULE, type NightId } from '../data/schedule';
import { formatWindow } from '../eta/arrival';
import type { Estimate } from '../eta/arrival';

const FT_PER_M = 3.28084;

export interface NightRoute {
  id: NightId;
  route: Route;
}

export interface NightMatch {
  nightId: NightId;
  distanceFt: number;
  /** Closest point on that night's route. */
  nearest: LonLat;
  /** Chainage of that point along the route, in metres. */
  m: number;
}

export type AddressKind = 'on-route' | 'nearby' | 'too-far' | 'outside';

export interface AddressResult {
  kind: AddressKind;
  /** Closest route first. Two entries only when both routes are a tie. Empty when outside Fircrest. */
  matches: NightMatch[];
}

/** Even-odd ray cast, so the boundary's excluded ring counts as outside. */
export const insideRings = (p: LonLat, rings: LonLat[][]): boolean => {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if (a.lat > p.lat !== b.lat > p.lat && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon) {
        inside = !inside;
      }
    }
  }
  return inside;
};

/** Classifies an address by its distance in feet to the nearest route, which also resolves overlapping neighborhoods. */
export const classifyAddress = (point: LonLat, routes: NightRoute[], boundary: LonLat[][]): AddressResult => {
  if (!insideRings(point, boundary)) return { kind: 'outside', matches: [] };

  const matches = routes
    .map(({ id, route }): NightMatch => {
      const hit = route.nearest(route.plane.toXY(point))!;
      return {
        nightId: id,
        distanceFt: hit.distance * FT_PER_M,
        nearest: route.plane.toLonLat(hit.point),
        m: hit.m
      };
    })
    .sort((a, b) => a.distanceFt - b.distanceFt);

  const best = matches[0];
  const kind: AddressKind =
    best.distanceFt <= SCHEDULE.onRouteFt ? 'on-route' : best.distanceFt <= SCHEDULE.nearbyFt ? 'nearby' : 'too-far';

  const runnerUp = matches[1];
  const tied =
    runnerUp &&
    kind !== 'too-far' &&
    runnerUp.distanceFt <= SCHEDULE.nearbyFt &&
    runnerUp.distanceFt - best.distanceFt <= SCHEDULE.tieFt;
  return { kind, matches: tied ? [best, runnerUp] : [best] };
};

export const roundFt = (ft: number) => Math.max(10, Math.round(ft / 10) * 10);

export interface AddressMessage {
  title: string;
  lines: string[];
}

/** What the popup needs to say about one match's timing; absent when no estimate can be made. */
export type EstimateFor = (match: NightMatch) => Estimate | undefined;

const windowLine = (e: Estimate): string | undefined => {
  switch (e.status) {
    case 'upcoming':
      return e.window ? `Plan to be outside between ${formatWindow(e.window).replace(' to ', ' and ')}.` : undefined;
    case 'due':
      return 'Santa is due any time now.';
    case 'passed':
      return `${e.text}.`;
    default:
      return undefined;
  }
};

/** Popup text for a result, with an arrival window when an estimate is available. */
export const describeAddress = (street: string, result: AddressResult, estimateFor?: EstimateFor): AddressMessage => {
  const { kind, matches } = result;
  if (kind === 'outside') return { title: street, lines: ['Santa only visits Fircrest.'] };

  const best = matches[0];
  const ft = roundFt(best.distanceFt).toLocaleString('en-US');
  if (kind === 'too-far') {
    return { title: street, lines: [`Santa isn't visiting this address. The nearest route is about ${ft} ft away.`] };
  }

  const lines = matches.flatMap((m) => {
    const night = SCHEDULE.nights[m.nightId];
    const estimate = estimateFor?.(m);
    const detail = estimate && windowLine(estimate);
    return detail
      ? [`${night.neighborhood}: Santa will pass on ${night.date}.`, detail]
      : [`${night.neighborhood}: Santa will pass on ${night.date} after ${night.startTime}!`];
  });
  if (kind === 'nearby') lines.unshift(`Santa passes about ${ft} ft away.`);
  return { title: street, lines };
};
