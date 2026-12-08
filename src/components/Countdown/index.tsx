import { useState } from 'react';
import { countdownTickMs, currentPhase, formatCountdown } from '../../eta/phase';
import { SCHEDULE } from '../../data/schedule';
import { useNow } from '../useNow';

const clockFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short'
});

/** The next night's start and the ms until it, or undefined when no night is waiting to start. */
const untilNext = (at: number) => {
  const info = currentPhase(at);
  if (info.phase !== 'before' && info.phase !== 'between') return undefined;
  return { nightId: info.nightId, ms: SCHEDULE.nights[info.nightId].startMs - at };
};

/** Countdown to the next night's start plus the current local time. Hidden once nothing is waiting to start. */
export const Countdown = () => {
  const [tick, setTick] = useState(1000);
  const at = useNow(tick);
  const next = untilNext(at);
  const wanted = next ? countdownTickMs(next.ms) : 60_000;
  if (wanted !== tick) setTick(wanted);
  if (!next) return null;
  const label = next.ms < 1000 ? 'Starting now' : `Starts in ${formatCountdown(next.ms)}`;
  return (
    <p data-testid='countdown'>
      {label} · now {clockFormat.format(at)}
    </p>
  );
};
