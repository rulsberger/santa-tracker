import type { Fix } from '../eta/tracker';
import { PollingSource } from './polling';
import type { FetchResult } from './polling';
import type { PositionSource } from './types';

export interface TrackLayerConfig {
  /** Feature layer endpoint, e.g. `.../FeatureServer/1` (no `/query`). Public layers need no token. */
  url: string;
  timeField: string;
  speedField: string;
  accuracyField: string;
  pollMs: number;
  /** No fix for this long means the signal is lost (ms). */
  staleMs: number;
}

type Env = Partial<Record<string, string | undefined>>;

const positive = (v: string | undefined, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** Reads the `VITE_TRACK_*` settings; without a layer URL the clock estimate is used instead. */
export const readTrackConfig = (env: Env = import.meta.env): TrackLayerConfig | undefined => {
  const url = env.VITE_TRACK_LAYER_URL?.trim().replace(/\/+$/, '');
  if (!url) return undefined;
  return {
    url,
    timeField: env.VITE_TRACK_FIELD_TIME || 'location_timestamp',
    speedField: env.VITE_TRACK_FIELD_SPEED || 'speed',
    accuracyField: env.VITE_TRACK_FIELD_ACCURACY || 'horizontal_accuracy',
    pollMs: positive(env.VITE_TRACK_POLL_MS, 3000),
    // The default tolerates one missed 60-second Field Maps upload.
    staleMs: positive(env.VITE_TRACK_STALE_S, 150) * 1000
  };
};

/** `?startzone=any` lets the first fix land anywhere on the route, to test with a drive of a few streets. */
export const isStartAnywhere = (search: string): boolean => new URLSearchParams(search).get('startzone') === 'any';

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

interface LayerResponse {
  error?: { message?: string };
  features?: { attributes?: Record<string, unknown>; geometry?: { x?: unknown; y?: unknown } | null }[];
}

/** The newest point as a fix, or undefined for a point without a time or a position. */
export const toFix = (
  feature: NonNullable<LayerResponse['features']>[number],
  config: TrackLayerConfig
): Fix | undefined => {
  const a = feature.attributes ?? {};
  const t = a[config.timeField];
  const lon = feature.geometry?.x;
  const lat = feature.geometry?.y;
  if (!finite(t) || !finite(lon) || !finite(lat)) return undefined;
  const speed = a[config.speedField];
  const acc = a[config.accuracyField];
  return {
    t,
    lon,
    lat,
    // Some devices report -1 for "unknown".
    speed: finite(speed) && speed >= 0 ? speed : undefined,
    acc: finite(acc) && acc >= 0 ? acc : undefined
  };
};

export const queryUrl = (config: TrackLayerConfig): string => {
  const params = new URLSearchParams({
    where: '1=1',
    outFields: [config.timeField, config.speedField, config.accuracyField].join(','),
    orderByFields: `${config.timeField} DESC`,
    resultRecordCount: '1',
    returnGeometry: 'true',
    outSR: '4326',
    f: 'json'
  });
  return `${config.url}/query?${params}`;
};

/** Reads the newest point; fixes at or before `after` are dropped (the tracker ignores repeats too). */
export const fetchNewest = async (
  config: TrackLayerConfig,
  after: number | undefined,
  fetchFn: typeof fetch
): Promise<FetchResult> => {
  const res = await fetchFn(queryUrl(config));
  if (!res.ok) throw new Error(`Position layer returned ${res.status}`);
  const body = (await res.json()) as LayerResponse;
  if (body.error) throw new Error(body.error.message ?? 'Position layer error');
  const fix = body.features?.[0] && toFix(body.features[0], config);
  if (!fix || (after !== undefined && fix.t <= after)) return { fixes: [], cursor: after };
  return { fixes: [fix], cursor: fix.t };
};

/** Polls the layer for the newest device position. The layer is public, so there is no proxy or token. */
export const createTrackLayerSource = (
  config: TrackLayerConfig,
  fetchFn: typeof fetch = (...a) => fetch(...a),
  options: Partial<ConstructorParameters<typeof PollingSource>[0]> = {}
): PositionSource =>
  new PollingSource({
    fetchHistory: () => fetchNewest(config, undefined, fetchFn),
    fetchSince: (cursor) => fetchNewest(config, typeof cursor === 'number' ? cursor : undefined, fetchFn),
    intervalMs: config.pollMs,
    jitterMs: Math.min(500, config.pollMs / 4),
    hiddenIntervalMs: 30_000,
    maxBackoffMs: 30_000,
    ...options
  });
