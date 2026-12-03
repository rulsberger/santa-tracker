import type { Fix } from '../eta/tracker';
import type { PositionSource, SourceHandlers } from './types';

export interface FetchResult {
  fixes: Fix[];
  /** Opaque cursor (e.g. highest OBJECTID) passed back on the next call. */
  cursor: string | number | undefined;
}

export interface PollingOptions {
  /** Loads the night's earlier fixes (paged internally by the adapter). */
  fetchHistory: () => Promise<FetchResult>;
  /** Loads fixes newer than the cursor. */
  fetchSince: (cursor: FetchResult['cursor']) => Promise<FetchResult>;
  intervalMs?: number;
  /** Random +/- spread so viewers do not poll in lockstep. */
  jitterMs?: number;
  hiddenIntervalMs?: number;
  maxBackoffMs?: number;
  isHidden?: () => boolean;
  /** Subscribe to visibility changes; returns an unsubscribe function. */
  onVisibilityChange?: (cb: () => void) => () => void;
  random?: () => number;
}

const browserHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

const browserVisibility = (cb: () => void): (() => void) => {
  if (typeof document === 'undefined') return () => {};
  document.addEventListener('visibilitychange', cb);
  return () => document.removeEventListener('visibilitychange', cb);
};

/** Polls a fetch adapter: history once, then deltas, with hidden-tab slowdown and error backoff. */
export class PollingSource implements PositionSource {
  private readonly o: Required<Omit<PollingOptions, 'fetchHistory' | 'fetchSince'>> &
    Pick<PollingOptions, 'fetchHistory' | 'fetchSince'>;
  private handlers?: SourceHandlers;
  private cursor: FetchResult['cursor'];
  private timer?: ReturnType<typeof setTimeout>;
  private unsubscribe?: () => void;
  private failures = 0;
  private running = false;
  private inFlight = false;
  private loadedHistory = false;

  constructor(options: PollingOptions) {
    this.o = {
      intervalMs: 12_000,
      jitterMs: 2_000,
      hiddenIntervalMs: 60_000,
      maxBackoffMs: 60_000,
      isHidden: browserHidden,
      onVisibilityChange: browserVisibility,
      random: Math.random,
      ...options
    };
  }

  start(handlers: SourceHandlers): void {
    this.stop();
    this.handlers = handlers;
    this.running = true;
    this.loadedHistory = false;
    this.failures = 0;
    this.unsubscribe = this.o.onVisibilityChange(() => {
      // Catch up the gap immediately when the tab becomes visible again.
      if (this.running && !this.o.isHidden()) void this.tick();
    });
    handlers.onStatus('loading-history');
    void this.tick();
  }

  stop(): void {
    this.running = false;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private nextDelay(): number {
    if (this.failures > 0) {
      return Math.min(this.o.maxBackoffMs, this.o.intervalMs * 2 ** (this.failures - 1));
    }
    if (this.o.isHidden()) return this.o.hiddenIntervalMs;
    return this.o.intervalMs + (this.o.random() * 2 - 1) * this.o.jitterMs;
  }

  private schedule(): void {
    if (!this.running) return;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.tick();
    }, this.nextDelay());
  }

  private async tick(): Promise<void> {
    if (!this.running || this.inFlight) return;
    this.inFlight = true;
    try {
      const kind = this.loadedHistory ? 'live' : 'history';
      const result = this.loadedHistory ? await this.o.fetchSince(this.cursor) : await this.o.fetchHistory();
      if (!this.running) return;
      this.loadedHistory = true;
      this.cursor = result.cursor ?? this.cursor;
      this.failures = 0;
      if (result.fixes.length || kind === 'history') this.handlers?.onFixes(result.fixes, kind);
      this.handlers?.onStatus('live');
    } catch {
      if (!this.running) return;
      this.failures++;
      this.handlers?.onStatus('reconnecting');
    } finally {
      this.inFlight = false;
      this.schedule();
    }
  }
}
