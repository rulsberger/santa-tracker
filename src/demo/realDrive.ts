import type { TimedFix } from '../source/mock';

/** The first 9 fixes of a Dec 13 Field Maps test drive from the start (Wednesday route), one a minute. */
const REAL: [string, number, number, number][] = [
  ['19:53:58', -122.50949, 47.23503, 0],
  ['19:54:57', -122.50652, 47.23443, 4.96],
  ['19:56:02', -122.50618, 47.23704, 5.5],
  ['19:57:07', -122.50611, 47.24031, 6.14],
  ['19:58:07', -122.50724, 47.24247, 4.74],
  ['19:59:07', -122.50738, 47.23977, 4.58],
  ['20:00:12', -122.50741, 47.23671, 4.2],
  ['20:01:12', -122.50624, 47.23545, 5.15],
  ['20:02:17', -122.50786, 47.23634, 5.89]
];

/** The recorded fixes with arrival equal to their time, ready for a MockSource. */
export const realDriveFixes = (): TimedFix[] =>
  REAL.map(([time, lon, lat, speed]) => {
    const [h, m, s] = time.split(':').map(Number);
    const t = Date.UTC(2026, 11, 14, h + 8, m, s);
    return { t, lon, lat, speed, arrival: t };
  });
