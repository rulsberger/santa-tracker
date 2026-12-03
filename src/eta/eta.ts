const SPREAD_LOW = 0.8;
const SPREAD_HIGH = 1.25;

export interface EtaRange {
  /** Whole minutes, low <= high. */
  low: number;
  high: number;
}

/** Turns distance and rolling pace into a deliberately imprecise range. */
export function etaRange(distanceM: number, paceMps: number): EtaRange {
  const minutes = distanceM / paceMps / 60;
  const low = Math.max(0, Math.floor(minutes * SPREAD_LOW));
  const high = Math.max(low + 1, Math.ceil(minutes * SPREAD_HIGH));
  return { low, high };
}

export function formatEta({ low, high }: EtaRange): string {
  if (high <= 1) return 'less than a minute';
  if (low >= 90) return 'over an hour';
  return `about ${low}\u2013${high} min`;
}
