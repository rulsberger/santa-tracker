import { action, computed, makeObservable, observable } from 'mobx';
import state from './state';
import tracker from './tracker';

/** The longest the first-load loader stays up before the app reveals anyway. */
export const READY_TIMEOUT_MS = 10_000;
/** The 3D scene needs its terrain and Google mesh to stream in first, so its loader may stay up longer. */
export const SCENE_READY_TIMEOUT_MS = 20_000;

/** Gates the first reveal of the map or scene until everything is drawn and, in live mode, Santa is ready. */
export class ReadinessStore {
  /** The active view has drawn, is idle, and its initial camera move has settled. */
  viewDrawn: boolean = false;
  /** The view has initialised (first stage of the loader's progress). */
  viewReady: boolean = false;
  /** The Santa model is still loading; set when the 3D view starts loading him, cleared on load or failure. */
  santaPending: boolean = false;
  timedOut: boolean = false;
  /** Latched once the gate has opened, so later tracker or view changes never bring the loader back. */
  revealed: boolean = false;

  constructor() {
    makeObservable(this, {
      viewDrawn: observable,
      viewReady: observable,
      santaPending: observable,
      timedOut: observable,
      revealed: observable,
      setViewDrawn: action,
      setViewReady: action,
      setSantaPending: action,
      markTimedOut: action,
      markRevealed: action,
      ready: computed,
      progress: computed,
      message: computed
    });
  }

  setViewDrawn() {
    this.viewDrawn = true;
  }

  setViewReady() {
    this.viewReady = true;
  }

  setSantaPending(pending: boolean) {
    this.santaPending = pending;
  }

  markTimedOut() {
    this.timedOut = true;
  }

  markRevealed() {
    this.revealed = true;
  }

  get ready(): boolean {
    if (this.revealed || this.timedOut) return true;
    if (!this.viewDrawn) return false;
    if (!state.liveMode) return true;
    return tracker.snapshot != null && !this.santaPending;
  }

  /** Whether the live-only work (first tracker snapshot, Santa's model) is finished; trivially true outside live mode. */
  private get santaReady(): boolean {
    return !state.liveMode || (tracker.snapshot != null && !this.santaPending);
  }

  /** 0 to 1, from the real stages: view initialised, view drawn, then Santa (live only). */
  get progress(): number {
    if (this.revealed || this.ready) return 1;
    const live = state.liveMode;
    let p = 0.05;
    if (this.viewReady) p = live ? 0.25 : 0.4;
    if (this.viewDrawn) p = live ? 0.7 : 0.95;
    if (this.viewDrawn && live && tracker.snapshot != null) p = 0.85;
    return p;
  }

  /** The cute status line for the current stage. */
  get message(): string {
    if (this.ready) return 'Off we go!';
    if (!this.viewReady) return 'The elves are polishing the sleigh…';
    if (!this.viewDrawn) return 'The reindeer are getting their harnesses on…';
    if (!this.santaReady) return 'Santa is checking his list twice…';
    return 'Off we go!';
  }

  /** Starts the timeout. Returns a disposer. */
  startTimeout(ms: number = READY_TIMEOUT_MS): () => void {
    const timer = setTimeout(() => this.markTimedOut(), ms);
    return () => clearTimeout(timer);
  }
}

const readiness = new ReadinessStore();
export default readiness;
