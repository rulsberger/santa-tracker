import { beforeEach, describe, expect, it, vi } from 'vitest';
import readiness, { READY_TIMEOUT_MS } from '../../../src/stores/readiness';
import state from '../../../src/stores/state';
import tracker from '../../../src/stores/tracker';

const reset = () => {
  readiness.viewDrawn = false;
  readiness.viewReady = false;
  readiness.santaPending = false;
  readiness.timedOut = false;
  readiness.revealed = false;
  state.liveMode = false;
  tracker.snapshot = undefined;
};

describe('readiness store', () => {
  beforeEach(reset);

  it('is not ready until the view has drawn and settled', () => {
    expect(readiness.ready).toBe(false);
    readiness.setViewDrawn();
    expect(readiness.ready).toBe(true);
  });

  it('waits for the first tracker snapshot in live mode', () => {
    state.liveMode = true;
    readiness.setViewDrawn();
    expect(readiness.ready).toBe(false);
    tracker.snapshot = {} as typeof tracker.snapshot;
    expect(readiness.ready).toBe(true);
  });

  it('waits for the Santa model, and treats a failed load as settled', () => {
    state.liveMode = true;
    tracker.snapshot = {} as typeof tracker.snapshot;
    readiness.setViewDrawn();
    readiness.setSantaPending(true);
    expect(readiness.ready).toBe(false);
    readiness.setSantaPending(false);
    expect(readiness.ready).toBe(true);
  });

  it('stays ready once revealed', () => {
    state.liveMode = true;
    readiness.markRevealed();
    expect(readiness.ready).toBe(true);
  });

  it('advances progress and the message with the load stages', () => {
    const start = readiness.progress;
    readiness.setViewReady();
    const ready = readiness.progress;
    const readyMessage = readiness.message;
    readiness.setViewDrawn();
    expect(start).toBeLessThan(ready);
    expect(ready).toBeLessThan(readiness.progress);
    expect(readiness.message).not.toBe(readyMessage);
    readiness.markRevealed();
    expect(readiness.progress).toBe(1);
  });

  it('becomes ready after the timeout', () => {
    vi.useFakeTimers();
    const stop = readiness.startTimeout();
    expect(readiness.ready).toBe(false);
    vi.advanceTimersByTime(READY_TIMEOUT_MS);
    expect(readiness.ready).toBe(true);
    stop();
    vi.useRealTimers();
  });
});
