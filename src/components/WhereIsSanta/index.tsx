import { useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { demoNights } from '../../demo/demo';
import { SCHEDULE } from '../../data/schedule';
import type { NightId } from '../../data/schedule';
import { now } from '../../eta/clock';
import { currentPhase } from '../../eta/phase';
import { streetRuns } from '../../eta/streets';
import { smoothedM } from '../../stores/glide';
import state from '../../stores/state';
import tracker from '../../stores/tracker';
import styles from './WhereIsSanta.module.css';

/** One line that says which neighborhood Santa is in (live) or which one he visits next (before the event). */
export const WhereIsSanta = observer(() => {
  const live = state.liveMode;
  const nightId: NightId | undefined = live ? (tracker.nightId ?? undefined) : nextNight();
  const segments = useMemo(() => demoNights.find((n) => n.id === nightId)?.segments ?? [], [nightId]);
  const runs = useMemo(() => streetRuns(segments), [segments]);
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [live]);
  if (!nightId) return <p className={styles.line}>Thanks for watching, and Merry Christmas!</p>;

  const night = SCHEDULE.nights[nightId];
  if (!live) {
    return (
      <p className={styles.line} data-testid='where-santa'>
        Next: <strong>{night.neighborhood}</strong>, {night.date}
      </p>
    );
  }
  const snap = tracker.snapshot;
  if (!snap || snap.state === 'not-started') {
    return (
      <p className={styles.line} data-testid='where-santa'>
        Starting in <strong>{night.neighborhood}</strong> at {night.startTime}
      </p>
    );
  }
  if (snap.state === 'finished') {
    return (
      <p className={styles.line} data-testid='where-santa'>
        Finished in <strong>{night.neighborhood}</strong>
      </p>
    );
  }
  // The drawn sleigh runs ahead of the last fix, so name the street under it, not under the fix.
  const m = Math.max(snap.mHigh, smoothedM(performance.now()) ?? 0);
  const street =
    segments.filter((s) => s.startM <= m && s.street.trim()).pop()?.street ??
    runs.filter((r) => r.startM <= m).pop()?.street;
  return (
    <p className={styles.line} data-testid='where-santa'>
      In <strong>{night.neighborhood}</strong>
      {street ? `, on ${street}` : ''}
    </p>
  );
});

const nextNight = (): NightId | undefined => {
  const info = currentPhase(now());
  return info.phase === 'before' || info.phase === 'between' || info.phase === 'live' ? info.nightId : undefined;
};
