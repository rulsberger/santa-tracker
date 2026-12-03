import type { Fix } from '../eta/tracker';
import type { PositionSource, SourceHandlers } from './types';

export interface TimedFix extends Fix {
  /** When the fix reaches the server (epoch ms). */
  arrival: number;
}

export interface MockOptions {
  /** Virtual seconds per real second. */
  speed?: number;
  /** Real ms between deliveries. */
  tickMs?: number;
  /** Virtual time (epoch ms) at start; fixes that arrived by then are delivered as history. */
  startAt?: number;
}

/** Replays pre-timed fixes (e.g. simulator output) with no network access. */
export class MockSource implements PositionSource {
  private readonly fixes: TimedFix[];
  private readonly speed: number;
  private readonly tickMs: number;
  private virtual: number;
  private next = 0;
  private timer?: ReturnType<typeof setInterval>;

  constructor(fixes: TimedFix[], options: MockOptions = {}) {
    this.fixes = [...fixes].sort((a, b) => a.arrival - b.arrival || a.t - b.t);
    this.speed = options.speed ?? 10;
    this.tickMs = options.tickMs ?? 1000;
    this.virtual = options.startAt ?? this.fixes[0]?.arrival ?? 0;
  }

  /** The replay's "now", for staleness checks in place of the wall clock. */
  virtualNow(): number {
    return this.virtual;
  }

  start(handlers: SourceHandlers): void {
    this.stop();
    handlers.onStatus('loading-history');
    handlers.onFixes(this.take(), 'history');
    handlers.onStatus('live');
    this.timer = setInterval(() => {
      this.virtual += this.tickMs * this.speed;
      const batch = this.take();
      if (batch.length) handlers.onFixes(batch, 'live');
    }, this.tickMs);
  }

  stop(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }

  private take(): Fix[] {
    const out: Fix[] = [];
    while (this.next < this.fixes.length && this.fixes[this.next].arrival <= this.virtual) {
      const { arrival: _arrival, ...fix } = this.fixes[this.next++];
      out.push(fix);
    }
    return out;
  }
}
