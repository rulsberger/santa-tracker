import type { Fix } from '../../src/eta/tracker';
import type { LonLat, XY } from '../../src/eta/geometry';
import { LocalPlane } from '../../src/eta/geometry';
import { Route } from '../../src/eta/route';

/** Fircrest, WA (approximate centre) used as the origin for synthetic routes. */
export const FIRCREST: LonLat = { lon: -122.5189, lat: 47.2415 };

export function routeFromXY(points: XY[], origin: LonLat = FIRCREST): Route {
  const plane = new LocalPlane(origin);
  return new Route(points.map((p) => plane.toLonLat(p)));
}

/** Small seeded PRNG (mulberry32) so scenarios are reproducible. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Dwell {
  atM: number;
  seconds: number;
}

export interface Dropout {
  fromS: number;
  toS: number;
  /** Deliver the missed fixes as a backlog burst at the end of the outage (default true). */
  burst?: boolean;
}

export interface Detour {
  fromM: number;
  toM: number;
  /** Peak sideways offset from the route in metres. */
  offset: number;
}

export interface DriveOptions {
  startT?: number;
  /** Cruising speed in m/s. */
  speed?: number;
  /** Seconds between fixes. */
  intervalS?: number;
  /** Std-dev-like GPS noise in metres. */
  jitter?: number;
  seed?: number;
  accuracy?: number;
  dwells?: Dwell[];
  dropouts?: Dropout[];
  detour?: Detour;
}

export interface SimFix extends Fix {
  /** When the fix reaches the server (epoch ms); differs from t after a dropout. */
  arrival: number;
  /** Ground-truth chainage of the vehicle. */
  truthM: number;
}

/** Drives a route end to end and returns the fixes a phone would produce. */
export function drive(route: Route, opts: DriveOptions = {}): SimFix[] {
  const {
    startT = Date.UTC(2026, 11, 9, 1, 30),
    speed = 8,
    intervalS = 5,
    jitter = 0,
    seed = 1,
    accuracy = 8,
    dwells = [],
    dropouts = [],
    detour
  } = opts;
  const rand = rng(seed);
  const noise = () => (rand() + rand() + rand() - 1.5) * (jitter / 0.75);
  const pendingDwells = [...dwells].sort((a, b) => a.atM - b.atM);

  const out: SimFix[] = [];
  let m = 0;
  let s = 0;
  let dwellLeft = 0;

  while (m <= route.length) {
    const base = route.pointAt(m);
    let { x, y } = base;

    if (detour && m >= detour.fromM && m <= detour.toM) {
      const f = Math.sin(((m - detour.fromM) / (detour.toM - detour.fromM)) * Math.PI);
      const seg = route.segmentAt(m);
      const a = route.points[seg];
      const b = route.points[seg + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      x += (-(b.y - a.y) / len) * detour.offset * f;
      y += ((b.x - a.x) / len) * detour.offset * f;
    }

    const t = startT + s * 1000;
    const ll = route.plane.toLonLat({ x: x + noise(), y: y + noise() });
    out.push({ t, lon: ll.lon, lat: ll.lat, acc: accuracy, arrival: t, truthM: m });

    if (m >= route.length) break;

    if (dwellLeft <= 0 && pendingDwells.length && m >= pendingDwells[0].atM) {
      dwellLeft = pendingDwells.shift()!.seconds;
    }
    if (dwellLeft > 0) dwellLeft -= intervalS;
    else m = Math.min(route.length, m + speed * intervalS);
    s += intervalS;
  }

  const result: SimFix[] = [];
  for (const f of out) {
    const sec = (f.t - startT) / 1000;
    const drop = dropouts.find((d) => sec >= d.fromS && sec < d.toS);
    if (!drop) result.push(f);
    else if (drop.burst !== false) result.push({ ...f, arrival: startT + drop.toS * 1000 });
  }
  return result.sort((a, b) => a.arrival - b.arrival || a.t - b.t);
}
