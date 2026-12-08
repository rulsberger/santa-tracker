import { SCHEDULE } from '../data/schedule';
import type { NightId } from '../data/schedule';
import type { EtaContext } from '../eta/arrival';
import { now } from '../eta/clock';
import state from './state';
import tracker from './tracker';

/**
 * Everything the estimate math needs for one night. Only the night being tracked uses the tracker's position;
 * any other night falls back to its scheduled start.
 */
export const etaContext = (nightId: NightId, nowMs: number = now()): EtaContext => {
  const tracked = state.liveMode && tracker.nightId === nightId;
  return {
    nowMs,
    startMs: (tracked ? tracker.startMs : undefined) ?? SCHEDULE.nights[nightId].startMs,
    kind: state.positionKind === 'estimated' ? 'estimated' : 'measured',
    snapshot: tracked ? tracker.snapshot : undefined,
    assumedPace: state.assumedPaceMps
  };
};
