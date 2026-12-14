import { estimateAt } from './arrival';
import type { Estimate, EtaContext } from './arrival';
import { LIST_AHEAD } from './constants';
import type { StreetRun } from './streets';

export type RowStatus = 'passed' | 'current' | 'upcoming';

export interface UpcomingRow {
  run: StreetRun;
  status: RowStatus;
  /** Arrival estimate; for the pinned address row it is for the address itself, not the start of the street. */
  estimate: Estimate;
  pinned: boolean;
}

export interface UpcomingOptions {
  /** Show every run instead of the window around Santa. */
  expanded?: boolean;
  /** How many streets after the current one to show; defaults to `LIST_AHEAD`. */
  ahead?: number;
  /** Chainage of a searched address; its street stays in the list with the address's own estimate. */
  pinnedM?: number;
  /** Where the drawn sleigh is; the current street follows it when it is ahead of the last fix. */
  shownM?: number;
}

export interface UpcomingList {
  rows: UpcomingRow[];
  /** Runs left out before and after the visible window. */
  hiddenBefore: number;
  hiddenAfter: number;
}

/** Index of the run Santa is on, or -1 before he has started. */
export const currentRunIndex = (runs: StreetRun[], ctx: EtaContext, shownM?: number): number => {
  const snap = ctx.snapshot;
  if (!snap || snap.state === 'not-started') return -1;
  if (snap.state === 'finished') return runs.length;
  const m = Math.max(snap.mHigh, shownM ?? 0);
  let idx = -1;
  runs.forEach((r, i) => {
    if (r.startM <= m) idx = i;
  });
  return idx;
};

/**
 * The streets to show: the current one and the next few (passed streets are left to the caller to offer on request), or everything when expanded. With no
 * reliable position the rows carry no times.
 */
export const upcomingList = (runs: StreetRun[], ctx: EtaContext, options: UpcomingOptions = {}): UpcomingList => {
  const ahead = options.ahead ?? LIST_AHEAD;
  const cur = currentRunIndex(runs, ctx, options.shownM);
  const first = options.expanded ? 0 : Math.max(0, cur);
  const last = options.expanded ? runs.length - 1 : Math.min(runs.length - 1, cur < 0 ? ahead - 1 : cur + ahead);
  const pinnedIdx =
    options.pinnedM === undefined
      ? -1
      : runs.findIndex((r) => options.pinnedM! >= r.startM && options.pinnedM! < r.endM);

  const rows: UpcomingRow[] = [];
  runs.forEach((run, i) => {
    const pinned = i === pinnedIdx;
    if (!pinned && (i < first || i > last)) return;
    const status: RowStatus = i < cur ? 'passed' : i === cur ? 'current' : 'upcoming';
    const estimate = estimateAt(pinned ? options.pinnedM! : run.startM, ctx);
    rows.push({ run, status, estimate, pinned });
  });

  const shown = new Set(rows.map((r) => r.run.id));
  const hidden = (from: number, to: number) => runs.slice(from, to).filter((r) => !shown.has(r.id)).length;
  return {
    rows,
    hiddenBefore: hidden(0, first),
    hiddenAfter: hidden(last + 1, runs.length)
  };
};
