import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import state from '../../stores/state';
import { countdownTickMs, currentPhase, formatCountdown } from '../../eta/phase';
import { SCHEDULE } from '../../data/schedule';
import { useNow } from '../useNow';
import styles from './Countdown.module.css';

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

/** The current time, plus a countdown to the next night's start while one is waiting to begin. */
export const Countdown = observer(() => {
  const [tick, setTick] = useState(1000);
  const at = useNow(tick);
  // The demo replay is not tied to the real schedule, so a countdown to it would contradict the replay.
  const next = state.liveMode ? undefined : untilNext(at);
  // Live demo replays can run faster than real time, so the clock refreshes every second while live.
  const wanted = next ? countdownTickMs(next.ms) : state.liveMode ? 1000 : 60_000;
  if (wanted !== tick) setTick(wanted);
  const clock = `Now ${clockFormat.format(at)}`;
  const label = !next
    ? clock
    : next.ms < 1000
      ? `Starting now · ${clock}`
      : `Starts in ${formatCountdown(next.ms)} · ${clock}`;
  return (
    <p className={styles.line} data-testid='countdown'>
      {label}
    </p>
  );
});
