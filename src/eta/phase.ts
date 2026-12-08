import { NIGHT_MAX_MS } from './constants';
import { NIGHT_ORDER, SCHEDULE, type NightId } from '../data/schedule';

export type Phase = 'before' | 'live' | 'between' | 'after';

export interface PhaseInfo {
  phase: Phase;
  /** The night in progress, or the next one to start. Undefined after the last night. */
  nightId?: NightId;
}

/**
 * Where the event is at `now`. A night counts as live from its start until its route finishes (`finished`) or
 * NIGHT_MAX_MS after it starts, whichever comes first.
 */
export const currentPhase = (now: number, finished: Partial<Record<NightId, boolean>> = {}): PhaseInfo => {
  for (let i = 0; i < NIGHT_ORDER.length; i++) {
    const id = NIGHT_ORDER[i];
    const { startMs } = SCHEDULE.nights[id];
    if (now < startMs) return { phase: i === 0 ? 'before' : 'between', nightId: id };
    if (now < startMs + NIGHT_MAX_MS && !finished[id]) return { phase: 'live', nightId: id };
  }
  return { phase: 'after' };
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Countdown text: days and hours, hours and minutes, then minutes and seconds in the final 10 minutes. */
export const formatCountdown = (ms: number): string => {
  const left = Math.max(0, ms);
  if (left >= DAY) {
    const days = Math.floor(left / DAY);
    const hours = Math.floor((left % DAY) / HOUR);
    return `${days}d ${hours}h`;
  }
  if (left >= 10 * MINUTE) {
    const hours = Math.floor(left / HOUR);
    const minutes = Math.floor((left % HOUR) / MINUTE);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  }
  const minutes = Math.floor(left / MINUTE);
  const seconds = Math.floor((left % MINUTE) / SECOND);
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
};

/** How often the countdown needs to redraw (ms). */
export const countdownTickMs = (ms: number): number => (ms <= 10 * MINUTE ? SECOND : ms <= DAY ? 30 * SECOND : MINUTE);
