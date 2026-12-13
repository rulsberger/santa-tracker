import { action, makeObservable, observable } from 'mobx';
import type { Route } from '../eta/route';
import { RouteTracker } from '../eta/tracker';
import type { TrackerOptions, TrackerSnapshot } from '../eta/tracker';
import type { PositionSource, SourceStatus } from '../source/types';
import type { NightId } from '../data/schedule';

const REFRESH_MS = 1000;

/** Connects a PositionSource to the route-progress engine and exposes the result to the UI. */
export class TrackerStore {
  snapshot: TrackerSnapshot | undefined = undefined;
  sourceStatus: SourceStatus = 'idle';

  private tracker?: RouteTracker;
  private source?: PositionSource;
  private timer?: ReturnType<typeof setInterval>;
  private now: () => number = Date.now;
  /** The night being tracked, and when its estimate counts from (epoch ms; virtual time in the demo replay). */
  nightId: NightId | undefined = undefined;
  startMs: number | undefined = undefined;

  constructor() {
    makeObservable<TrackerStore, 'setSnapshot'>(this, {
      snapshot: observable,
      sourceStatus: observable,
      nightId: observable,
      startMs: observable,
      setSnapshot: action,
      setSourceStatus: action,
      setNight: action
    });
  }

  get route(): Route | undefined {
    return this.tracker?.route;
  }

  setNight(nightId: NightId | undefined, startMs: number | undefined) {
    this.nightId = nightId;
    this.startMs = startMs;
  }

  start(route: Route, source: PositionSource, now?: () => number, options?: Partial<TrackerOptions>) {
    this.stop();
    this.tracker = new RouteTracker(route, options);
    this.source = source;
    this.now = now ?? Date.now;
    this.setSnapshot(this.tracker.snapshot(this.now()));

    source.start({
      onFixes: (fixes) => {
        for (const fix of fixes) this.tracker!.onFix(fix);
        this.refresh();
      },
      onStatus: (status) => this.setSourceStatus(status)
    });
    this.timer = setInterval(() => this.refresh(), REFRESH_MS);
  }

  stop() {
    this.source?.stop();
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    this.source = undefined;
    this.tracker = undefined;
    this.setNight(undefined, undefined);
    this.setSnapshot(undefined);
    this.setSourceStatus('idle');
  }

  setSourceStatus(status: SourceStatus) {
    this.sourceStatus = status;
  }

  private refresh() {
    if (this.tracker) this.setSnapshot(this.tracker.snapshot(this.now()));
  }

  private setSnapshot(snapshot: TrackerSnapshot | undefined) {
    this.snapshot = snapshot;
  }
}

const tracker = new TrackerStore();
export default tracker;
