import { Route } from '../eta/route';
import { drive, routeFromXY } from '../../tools/sim/simulate';
import { MockSource } from '../source/mock';

export interface Stop {
  id: string;
  label: string;
  /** Chainage along the route in metres. */
  m: number;
}

/** Synthetic street-grid loop near Fircrest, used until the real PD route is loaded. */
export const demoRoute: Route = routeFromXY([
  { x: 0, y: 0 },
  { x: 500, y: 0 },
  { x: 500, y: 250 },
  { x: 150, y: 250 },
  { x: 150, y: 500 },
  { x: 650, y: 500 },
  { x: 650, y: 750 },
  { x: 0, y: 750 }
]);

export const demoStops: Stop[] = [
  { id: 'alder', label: 'Alder Court', m: 250 },
  { id: 'birch', label: 'Birch Lane', m: 700 },
  { id: 'cedar', label: 'Cedar Way', m: 1200 },
  { id: 'dogwood', label: 'Dogwood Drive', m: 1700 },
  { id: 'elm', label: 'Elm Street', m: 2300 }
];

/** Replays a simulated night with stop-and-go, a dropout and a short detour. */
export function createDemoSource(): MockSource {
  const fixes = drive(demoRoute, {
    speed: 6,
    jitter: 3,
    seed: 7,
    dwells: [
      { atM: 700, seconds: 40 },
      { atM: 1700, seconds: 30 }
    ],
    dropouts: [{ fromS: 150, toS: 200 }],
    detour: { fromM: 1300, toM: 1450, offset: 80 }
  });
  return new MockSource(fixes, { speed: 12, tickMs: 1000 });
}
