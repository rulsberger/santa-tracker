import { Route } from '../eta/route';
import { drive } from '../../tools/sim/simulate';
import type { DriveOptions } from '../../tools/sim/simulate';
import { MockSource } from '../source/mock';
import { wednesdayRoute, wednesdaySegments } from '../data/routes/wednesday';
import { thursdayRoute, thursdaySegments } from '../data/routes/thursday';
import type { RouteSegment } from '../data/routes/types';

export interface Stop {
  id: string;
  label: string;
  /** Chainage along the route in metres. */
  m: number;
}

/** Real sleigh routes digitized from the city's maps (see tools/route-digitizer). */
export const demoRoute: Route = new Route(wednesdayRoute);

/** Placeholder stops spread along a route until the real stop list is available. */
const stopsAlong = (route: Route, stops: [string, string, number][]): Stop[] =>
  stops.map(([id, label, f]) => ({ id, label, m: Math.round(route.length * f) }));

export const demoStops: Stop[] = stopsAlong(demoRoute, [
  ['alder', 'Alder Court', 0.1],
  ['birch', 'Birch Lane', 0.3],
  ['cedar', 'Cedar Way', 0.5],
  ['dogwood', 'Dogwood Drive', 0.7],
  ['elm', 'Elm Street', 0.9]
]);

export const southRoute: Route = new Route(thursdayRoute);

export const southStops: Stop[] = stopsAlong(southRoute, [
  ['fir', 'Fir Place', 0.1],
  ['grove', 'Grove Street', 0.3],
  ['holly', 'Holly Lane', 0.5],
  ['ivy', 'Ivy Court', 0.7],
  ['juniper', 'Juniper Way', 0.9]
]);

export interface Night {
  id: 'north' | 'south';
  label: string;
  /** Display date for the night. */
  date: string;
  route: Route;
  /** Progress segments along the route, drawn visited or upcoming. */
  segments: RouteSegment[];
  stops: Stop[];
  createSource: () => MockSource;
}

/** Replay multiplier (virtual seconds per real second); `?speed=1` plays at real time, like the live night. */
const replaySpeed = (): number => {
  const raw = Number(new URLSearchParams(window.location.search).get('speed'));
  return Number.isFinite(raw) && raw > 0 ? raw : 12;
};

const simulate = (route: Route, opts: Omit<DriveOptions, 'speed' | 'jitter' | 'seed'>, seed: number) =>
  new MockSource(drive(route, { speed: 6, jitter: 3, seed, ...opts }), { speed: replaySpeed(), tickMs: 1000 });

/** Replays a simulated night with stop-and-go, a dropout and a short detour. */
export const demoNights: Night[] = [
  {
    id: 'north',
    label: 'North End',
    date: 'Wed, Dec 16',
    route: demoRoute,
    segments: wednesdaySegments,
    stops: demoStops,
    createSource: () =>
      simulate(
        demoRoute,
        {
          dwells: [
            { atM: demoStops[1].m, seconds: 40 },
            { atM: demoStops[3].m, seconds: 30 }
          ],
          dropouts: [{ fromS: 150, toS: 200 }],
          detour: { fromM: demoStops[2].m, toM: demoStops[2].m + 150, offset: 80 }
        },
        7
      )
  },
  {
    id: 'south',
    label: 'South End',
    date: 'Thu, Dec 17',
    route: southRoute,
    segments: thursdaySegments,
    stops: southStops,
    createSource: () =>
      simulate(
        southRoute,
        {
          dwells: [
            { atM: southStops[1].m, seconds: 35 },
            { atM: southStops[3].m, seconds: 45 }
          ],
          dropouts: [{ fromS: 280, toS: 340 }],
          detour: { fromM: southStops[2].m, toM: southStops[2].m + 150, offset: 70 }
        },
        11
      )
  }
];
