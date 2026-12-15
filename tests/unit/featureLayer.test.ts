import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createTrackLayerSource,
  fetchNewest,
  isStartAnywhere,
  queryUrl,
  readTrackConfig
} from '../../src/source/featureLayer';
import type { TrackLayerConfig } from '../../src/source/featureLayer';
import type { Fix } from '../../src/eta/tracker';

const config: TrackLayerConfig = {
  url: 'https://example.test/FeatureServer/1',
  timeField: 'location_timestamp',
  speedField: 'speed',
  accuracyField: 'horizontal_accuracy',
  pollMs: 3000,
  staleMs: 150_000
};

const point = (t: number, extra: Record<string, unknown> = {}) => ({
  features: [
    {
      attributes: { location_timestamp: t, speed: 5.4, horizontal_accuracy: 2.2, ...extra },
      geometry: { x: -122.51, y: 47.23 }
    }
  ]
});

const respond = (body: unknown, ok = true) =>
  vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => body }) as Response);

describe('readTrackConfig', () => {
  it('is off without a layer URL', () => {
    expect(readTrackConfig({})).toBeUndefined();
    expect(readTrackConfig({ VITE_TRACK_LAYER_URL: '  ' })).toBeUndefined();
  });

  it('defaults to the Field Maps fields and tolerates one missed upload', () => {
    expect(readTrackConfig({ VITE_TRACK_LAYER_URL: 'https://x/FeatureServer/1/' })).toEqual({
      url: 'https://x/FeatureServer/1',
      timeField: 'location_timestamp',
      speedField: 'speed',
      accuracyField: 'horizontal_accuracy',
      pollMs: 3000,
      staleMs: 150_000
    });
  });

  it('takes field names and timings from the environment', () => {
    const c = readTrackConfig({
      VITE_TRACK_LAYER_URL: 'https://x/FeatureServer/0',
      VITE_TRACK_FIELD_TIME: 'created_date',
      VITE_TRACK_POLL_MS: '5000',
      VITE_TRACK_STALE_S: '30'
    });
    expect(c).toMatchObject({ timeField: 'created_date', pollMs: 5000, staleMs: 30_000 });
  });
});

describe('queryUrl', () => {
  it('asks for the single newest point by device time in lon/lat', () => {
    const url = new URL(queryUrl(config));
    expect(url.pathname).toBe('/FeatureServer/1/query');
    expect(url.searchParams.get('orderByFields')).toBe('location_timestamp DESC');
    expect(url.searchParams.get('resultRecordCount')).toBe('1');
    expect(url.searchParams.get('outSR')).toBe('4326');
  });
});

describe('fetchNewest', () => {
  it('maps the point to a fix using the device time', async () => {
    const r = await fetchNewest(config, undefined, respond(point(1000)));
    expect(r.fixes).toEqual([{ t: 1000, lon: -122.51, lat: 47.23, speed: 5.4, acc: 2.2 }]);
    expect(r.cursor).toBe(1000);
  });

  it('drops a point that is not newer than the last one', async () => {
    const same = await fetchNewest(config, 1000, respond(point(1000)));
    expect(same.fixes).toEqual([]);
    expect(same.cursor).toBe(1000);
    const older = await fetchNewest(config, 2000, respond(point(1000)));
    expect(older.fixes).toEqual([]);
  });

  it('treats a negative speed as unknown and skips points without a position', async () => {
    const r = await fetchNewest(config, undefined, respond(point(1000, { speed: -1 })));
    expect(r.fixes[0].speed).toBeUndefined();
    const none = await fetchNewest(
      config,
      undefined,
      respond({ features: [{ attributes: { location_timestamp: 1 }, geometry: null }] })
    );
    expect(none.fixes).toEqual([]);
  });

  it('reads configured field names', async () => {
    const custom = { ...config, timeField: 'ts', speedField: 'spd' };
    const body = { features: [{ attributes: { ts: 7, spd: 3 }, geometry: { x: 1, y: 2 } }] };
    expect((await fetchNewest(custom, undefined, respond(body))).fixes[0]).toMatchObject({ t: 7, speed: 3 });
  });

  it('throws on HTTP failures and ArcGIS error bodies', async () => {
    await expect(fetchNewest(config, undefined, respond({}, false))).rejects.toThrow();
    await expect(fetchNewest(config, undefined, respond({ error: { message: 'nope' } }))).rejects.toThrow('nope');
  });
});

describe('createTrackLayerSource', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('polls for new fixes and delivers each one once, surviving a failed poll', async () => {
    const times = [1000, 1000, 1000, 2000];
    let calls = 0;
    const fetchFn = vi.fn(async () => {
      calls++;
      if (calls === 3) throw new Error('offline');
      return { ok: true, status: 200, json: async () => point(times.shift() ?? 2000) } as Response;
    });
    const batches: Fix[][] = [];
    const src = createTrackLayerSource(config, fetchFn as unknown as typeof fetch, {
      isHidden: () => false,
      onVisibilityChange: () => () => {},
      random: () => 0.5
    });
    src.start({ onFixes: (f) => batches.push(f), onStatus: () => {} });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(3000);
    await vi.advanceTimersByTimeAsync(3000);
    await vi.advanceTimersByTimeAsync(10_000);
    src.stop();
    expect(batches.map((b) => b[0].t)).toEqual([1000, 2000]);
  });
});

describe('isStartAnywhere', () => {
  it('is only on for ?startzone=any', () => {
    expect(isStartAnywhere('?startzone=any')).toBe(true);
    expect(isStartAnywhere('')).toBe(false);
    expect(isStartAnywhere('?startzone=1')).toBe(false);
  });
});
