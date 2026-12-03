import type { Fix } from '../eta/tracker';

export type SourceStatus = 'idle' | 'loading-history' | 'live' | 'reconnecting';

export type FixBatchKind = 'history' | 'live';

export interface SourceHandlers {
  /** History batches arrive first, in time order; live batches follow without repeats. */
  onFixes: (fixes: Fix[], kind: FixBatchKind) => void;
  onStatus: (status: SourceStatus) => void;
}

/** Anything that can feed vehicle fixes to the engine: hosted layer, relay, mock. */
export interface PositionSource {
  start(handlers: SourceHandlers): void;
  stop(): void;
}
