/** Static parade schedule. Dates are display strings; the night ids match `demoNights`. */
export const SCHEDULE = {
  startTime: '5:30 pm',
  /** An address within this many feet of a route counts as being on it. */
  onRouteFt: 150,
  /** Within this range Santa passes close enough to walk over. Beyond it Santa is not visiting. */
  nearbyFt: 800,
  /** Two routes this close in distance are both reported. */
  tieFt: 50,
  nights: {
    north: { neighborhood: 'North End', date: 'Wednesday, Dec 16', color: '#1f6fb2' },
    south: { neighborhood: 'South End', date: 'Thursday, Dec 17', color: '#c92a35' }
  }
} as const;

export type NightId = keyof typeof SCHEDULE.nights;
