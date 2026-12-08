const POLL_MS = 60_000;
const HIDDEN_POLL_MS = 5 * 60_000;
const JITTER = 0.2;

/** What `live.json` can say. Anything unrecognized means "not live". */
export interface GoLiveFlag {
  live: boolean;
  /** When the sleigh left the start (epoch ms), parsed from an ISO string. */
  startedAt?: number;
  paceMph?: number;
  paused?: boolean;
  /** A known chainage in metres, as of the time the flag was read. */
  positionM?: number;
}

export const NOT_LIVE: GoLiveFlag = { live: false };

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** Fails closed: only an explicit `live: true` turns live on; bad optional fields are dropped. */
export const parseFlag = (json: unknown): GoLiveFlag => {
  if (!json || typeof json !== 'object') return NOT_LIVE;
  const o = json as Record<string, unknown>;
  if (o.live !== true) return NOT_LIVE;
  const started = typeof o.startedAt === 'string' ? Date.parse(o.startedAt) : NaN;
  const pace = num(o.paceMph);
  const pos = num(o.positionM);
  return {
    live: true,
    startedAt: Number.isFinite(started) ? started : undefined,
    paceMph: pace !== undefined && pace > 0 ? pace : undefined,
    paused: o.paused === true ? true : undefined,
    positionM: pos !== undefined && pos >= 0 ? pos : undefined
  };
};

/** Where the go-live decision comes from; the feature-service change will provide another implementation. */
export interface GoLiveSource {
  start(onFlag: (flag: GoLiveFlag) => void): void;
  stop(): void;
}

export interface FlagPollerOptions {
  url?: string;
  fetchFn?: typeof fetch;
  isHidden?: () => boolean;
  random?: () => number;
}

/** Polls a static `live.json`. A failed poll while live keeps the last state; while not live it stays not live. */
export class LiveJsonSource implements GoLiveSource {
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = true;
  private last: GoLiveFlag = NOT_LIVE;
  private readonly url: string;
  private readonly fetchFn: typeof fetch;
  private readonly isHidden: () => boolean;
  private readonly random: () => number;

  constructor(options: FlagPollerOptions = {}) {
    this.url = options.url ?? `${import.meta.env.BASE_URL}live.json`;
    this.fetchFn = options.fetchFn ?? ((...a) => fetch(...a));
    this.isHidden = options.isHidden ?? (() => typeof document !== 'undefined' && document.hidden);
    this.random = options.random ?? Math.random;
  }

  start(onFlag: (flag: GoLiveFlag) => void): void {
    this.stop();
    this.stopped = false;
    const tick = async () => {
      try {
        const res = await this.fetchFn(this.url, { cache: 'no-store' });
        this.last = res.ok ? parseFlag(await res.json()) : this.last;
      } catch {
        // keep the last known state
      }
      if (this.stopped) return;
      onFlag(this.last);
      const base = this.isHidden() ? HIDDEN_POLL_MS : POLL_MS;
      this.timer = setTimeout(tick, base * (1 + (this.random() * 2 - 1) * JITTER));
    };
    void tick();
  }

  stop(): void {
    this.stopped = true;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }
}
