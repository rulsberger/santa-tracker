import { Route } from '../eta/route';
import { drive, routeFromXY } from '../../tools/sim/simulate';
import type { DriveOptions } from '../../tools/sim/simulate';
import { MockSource } from '../source/mock';

export interface Stop {
  id: string;
  label: string;
  /** Chainage along the route in metres. */
  m: number;
}

/** Synthetic routes sit inside the city boundary; they stand in until the real PD routes are loaded. */
const NORTH_ORIGIN = { lon: -122.524, lat: 47.233 };

/** Synthetic street-grid loop near Fircrest. */
export const demoRoute: Route = routeFromXY(
  [
    { x: 0, y: 0 },
    { x: 500, y: 0 },
    { x: 500, y: 250 },
    { x: 150, y: 250 },
    { x: 150, y: 500 },
    { x: 650, y: 500 },
    { x: 650, y: 750 },
    { x: 0, y: 750 }
  ],
  NORTH_ORIGIN
);

export const demoStops: Stop[] = [
  { id: 'alder', label: 'Alder Court', m: 250 },
  { id: 'birch', label: 'Birch Lane', m: 700 },
  { id: 'cedar', label: 'Cedar Way', m: 1200 },
  { id: 'dogwood', label: 'Dogwood Drive', m: 1700 },
  { id: 'elm', label: 'Elm Street', m: 2300 }
];

/** Second synthetic loop, laid out south of the first, standing in for the South End night. */
export const southRoute: Route = routeFromXY(
  [
    { x: 0, y: 0 },
    { x: 600, y: 0 },
    { x: 600, y: 200 },
    { x: 300, y: 200 },
    { x: 300, y: 450 },
    { x: 800, y: 450 },
    { x: 800, y: 700 },
    { x: 400, y: 700 },
    { x: 400, y: 900 },
    { x: 0, y: 900 }
  ],
  { lon: -122.5235, lat: 47.2178 }
);

export const southStops: Stop[] = [
  { id: 'fir', label: 'Fir Place', m: 300 },
  { id: 'grove', label: 'Grove Street', m: 900 },
  { id: 'holly', label: 'Holly Lane', m: 1450 },
  { id: 'ivy', label: 'Ivy Court', m: 2050 },
  { id: 'juniper', label: 'Juniper Way', m: 2750 }
];

export interface Night {
  id: 'north' | 'south';
  label: string;
  /** Display date for the night (placeholder until 2026 dates are confirmed). */
  date: string;
  route: Route;
  stops: Stop[];
  createSource: () => MockSource;
}

const simulate = (route: Route, opts: Omit<DriveOptions, 'speed' | 'jitter' | 'seed'>, seed: number) =>
  new MockSource(drive(route, { speed: 6, jitter: 3, seed, ...opts }), { speed: 12, tickMs: 1000 });

/** Replays a simulated night with stop-and-go, a dropout and a short detour. */
export const demoNights: Night[] = [
  {
    id: 'north',
    label: 'North End',
    date: 'Wed, Dec 9',
    route: demoRoute,
    stops: demoStops,
    createSource: () =>
      simulate(
        demoRoute,
        {
          dwells: [
            { atM: 700, seconds: 40 },
            { atM: 1700, seconds: 30 }
          ],
          dropouts: [{ fromS: 150, toS: 200 }],
          detour: { fromM: 1300, toM: 1450, offset: 80 }
        },
        7
      )
  },
  {
    id: 'south',
    label: 'South End',
    date: 'Thu, Dec 10',
    route: southRoute,
    stops: southStops,
    createSource: () =>
      simulate(
        southRoute,
        {
          dwells: [
            { atM: 900, seconds: 35 },
            { atM: 2050, seconds: 45 }
          ],
          dropouts: [{ fromS: 280, toS: 340 }],
          detour: { fromM: 1700, toM: 1850, offset: 70 }
        },
        11
      )
  }
];
