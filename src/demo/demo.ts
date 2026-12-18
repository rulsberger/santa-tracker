import { Route } from '../eta/route';
import { drive } from '../../tools/sim/simulate';
import type { DriveOptions } from '../../tools/sim/simulate';
import { MockSource } from '../source/mock';
import type { TimedFix } from '../source/mock';
import { realDriveFixes } from './realDrive';
import { wednesdayRoute, wednesdaySegments } from '../data/routes/wednesday';
import { thursdayRoute, thursdaySegments } from '../data/routes/thursday';
import { wednesdayGround } from '../data/routes/wednesday.ground';
import { thursdayGround } from '../data/routes/thursday.ground';
import type { RouteSegment } from '../data/routes/types';

/** Real sleigh routes digitized from the city's maps (see tools/route-digitizer). */
export const demoRoute: Route = new Route(wednesdayRoute);

/** Metres along a route at a fraction of its length, for placing the simulated stop-and-go and detour. */
const at = (route: Route, f: number) => Math.round(route.length * f);

export const southRoute: Route = new Route(thursdayRoute);

demoRoute.ground = wednesdayGround;
southRoute.ground = thursdayGround;

export interface Night {
  id: 'north' | 'south';
  label: string;
  /** Display date for the night. */
  date: string;
  route: Route;
  /** Progress segments along the route, drawn visited or upcoming. */
  segments: RouteSegment[];
  createSource: () => MockSource;
}

/** Replay multiplier (virtual seconds per real second); `?speed=1` plays at real time, like the live night. */
const replaySpeed = (): number => {
  const raw = Number(new URLSearchParams(window.location.search).get('speed'));
  return Number.isFinite(raw) && raw > 0 ? raw : 12;
};

const simulate = (route: Route, opts: Omit<DriveOptions, 'speed' | 'jitter' | 'seed'>, seed: number) =>
  new MockSource(drive(route, { speed: 6, jitter: 3, seed, ...opts }), { speed: replaySpeed(), tickMs: 1000 });

/** Her recorded fixes (all on the route), then a simulated drive from where they stop, one fix a minute. */
const realThenSimulated = (): TimedFix[] => {
  const real = realDriveFixes();
  const last = real[real.length - 1];
  const here = demoRoute.plane.toXY(last);
  const lastM = demoRoute.candidates(here, 0, demoRoute.length).sort((a, b) => a.distance - b.distance)[0].m;
  const rest = drive(demoRoute, { speed: 5.4, intervalS: 60, jitter: 4, accuracy: 5, seed: 7 }).filter(
    (f) => f.truthM > lastM
  );
  const tail = rest.map(({ truthM: _truthM, ...f }, i) => {
    const t = last.t + (i + 1) * 60_000;
    return { ...f, t, arrival: t };
  });
  return [...real, ...tail];
};

/** `?from=<minutes>` starts the replay that many minutes in, for recording a mid-route clip. */
const startedPartWay = (fixes: TimedFix[]): MockSource => {
  const minutes = Number(new URLSearchParams(window.location.search).get('from'));
  const first = Math.min(...fixes.map((f) => f.arrival));
  const startAt = Number.isFinite(minutes) && minutes > 0 ? first + minutes * 60_000 : undefined;
  return new MockSource(fixes, { speed: replaySpeed(), tickMs: 1000, startAt });
};

/** Replays a simulated night with stop-and-go, a dropout and a short detour. */
export const demoNights: Night[] = [
  {
    id: 'north',
    label: 'North End',
    date: 'Wed, Dec 16',
    route: demoRoute,
    segments: wednesdaySegments,
    createSource: () =>
      new URLSearchParams(window.location.search).has('real')
        ? startedPartWay(realThenSimulated())
        : simulate(
            demoRoute,
            {
              dwells: [
                { atM: at(demoRoute, 0.3), seconds: 40 },
                { atM: at(demoRoute, 0.7), seconds: 30 }
              ],
              dropouts: [{ fromS: 150, toS: 200 }],
              detour: { fromM: at(demoRoute, 0.5), toM: at(demoRoute, 0.5) + 150, offset: 80 }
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
    createSource: () =>
      simulate(
        southRoute,
        {
          dwells: [
            { atM: at(southRoute, 0.3), seconds: 35 },
            { atM: at(southRoute, 0.7), seconds: 45 }
          ],
          dropouts: [{ fromS: 280, toS: 340 }],
          detour: { fromM: at(southRoute, 0.5), toM: at(southRoute, 0.5) + 150, offset: 70 }
        },
        11
      )
  }
];
