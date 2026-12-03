import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { demoRoute } from '../../../src/demo/demo';
import { TrackerStore } from '../../../src/stores/tracker';
import type { PositionSource, SourceHandlers } from '../../../src/source/types';

class FakeSource implements PositionSource {
  handlers?: SourceHandlers;
  stopped = false;
  start(handlers: SourceHandlers) {
    this.handlers = handlers;
  }
  stop() {
    this.stopped = true;
  }
}

describe('TrackerStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('publishes a snapshot on start and relays source status', () => {
    const store = new TrackerStore();
    const source = new FakeSource();
    store.start(demoRoute, source, () => 0);

    expect(store.snapshot?.state).toBe('not-started');
    source.handlers!.onStatus('live');
    expect(store.sourceStatus).toBe('live');
    store.stop();
  });

  it('stop() halts the source and clears the snapshot', () => {
    const store = new TrackerStore();
    const source = new FakeSource();
    store.start(demoRoute, source, () => 0);
    store.stop();

    expect(source.stopped).toBe(true);
    expect(store.snapshot).toBeUndefined();
    expect(store.sourceStatus).toBe('idle');
    expect(vi.getTimerCount()).toBe(0);
  });
});
