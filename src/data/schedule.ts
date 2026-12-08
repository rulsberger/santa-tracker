/** Pacific time, where Fircrest is. Every displayed date and time is formatted in this zone. */
export const TIME_ZONE = 'America/Los_Angeles';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  weekday: 'long',
  month: 'short',
  day: 'numeric'
});
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });

/** "Wednesday, Dec 16" for an instant, in Fircrest time. */
export const formatDate = (ms: number): string => dateFormat.format(ms);

/** "5:30 PM" for an instant, in Fircrest time. */
export const formatTime = (ms: number): string => timeFormat.format(ms);

const night = (neighborhood: string, start: string, color: string) => {
  const startMs = Date.parse(start);
  return {
    neighborhood,
    /** Start instant (ISO with offset) and its epoch ms. */
    start,
    startMs,
    /** Display strings derived from the start, so they can never disagree with it. */
    date: formatDate(startMs),
    startTime: formatTime(startMs).toLowerCase(),
    color
  };
};

/** Static parade schedule. The night ids match `demoNights`. */
export const SCHEDULE = {
  /** An address within this many feet of a route counts as being on it. */
  onRouteFt: 150,
  /** Within this range Santa passes close enough to walk over. Beyond it Santa is not visiting. */
  nearbyFt: 800,
  /** Two routes this close in distance are both reported. */
  tieFt: 50,
  nights: {
    north: night('North End', '2026-12-16T17:30:00-08:00', '#1f6fb2'),
    south: night('South End', '2026-12-17T17:30:00-08:00', '#c92a35')
  }
};

export type NightId = keyof typeof SCHEDULE.nights;

/** Night ids in the order they happen. */
export const NIGHT_ORDER: NightId[] = (Object.keys(SCHEDULE.nights) as NightId[]).sort(
  (a, b) => SCHEDULE.nights[a].startMs - SCHEDULE.nights[b].startMs
);
