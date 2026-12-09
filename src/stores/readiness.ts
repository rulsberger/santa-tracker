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
  /** The Santa model is still loading; set when the 3D view starts loading him, cleared on load or failure. */
  santaPending: boolean = false;
  timedOut: boolean = false;
  /** Latched once the gate has opened, so later tracker or view changes never bring the loader back. */
  revealed: boolean = false;

  constructor() {
    makeObservable(this, {
      viewDrawn: observable,
      santaPending: observable,
      timedOut: observable,
      revealed: observable,
      setViewDrawn: action,
      setSantaPending: action,
      markTimedOut: action,
      markRevealed: action,
      ready: computed
    });
  }

  setViewDrawn() {
    this.viewDrawn = true;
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

  /** Starts the timeout. Returns a disposer. */
  startTimeout(ms: number = READY_TIMEOUT_MS): () => void {
    const timer = setTimeout(() => this.markTimedOut(), ms);
    return () => clearTimeout(timer);
  }
}

const readiness = new ReadinessStore();
export default readiness;
