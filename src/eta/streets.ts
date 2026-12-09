import type { RouteSegment } from '../data/routes/types';
import { MIN_RUN_M } from './constants';

export interface StreetRun {
  id: string;
  street: string;
  startM: number;
  endM: number;
}

const mergeSameStreet = (runs: StreetRun[]): StreetRun[] => {
  const out: StreetRun[] = [];
  for (const run of runs) {
    const last = out[out.length - 1];
    if (last && last.street === run.street) last.endM = run.endM;
    else out.push({ ...run });
  }
  return out;
};

/**
 * Street runs for a route: consecutive segments on one street merged, then runs shorter than `minM`, or with no street
 * name, folded into the run before them (or after, for the first). A street visited again later stays a separate run.
 */
export const streetRuns = (segments: RouteSegment[], minM = MIN_RUN_M): StreetRun[] => {
  const merged = mergeSameStreet(segments.map((s) => ({ id: s.id, street: s.street, startM: s.startM, endM: s.endM })));

  const folded: StreetRun[] = [];
  let carryStart: number | undefined;
  for (const run of merged) {
    if (run.endM - run.startM < minM || !run.street.trim()) {
      const prev = folded[folded.length - 1];
      if (prev) prev.endM = run.endM;
      else carryStart ??= run.startM;
      continue;
    }
    folded.push({ ...run, startM: carryStart ?? run.startM });
    carryStart = undefined;
  }
  // Every run was short: keep one run covering the whole route.
  if (!folded.length && merged.length) {
    folded.push({ ...merged[0], endM: merged[merged.length - 1].endM });
  }
  return mergeSameStreet(folded).map((r, i) => ({ ...r, id: `run-${i}` }));
};
