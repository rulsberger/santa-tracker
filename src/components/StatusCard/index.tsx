import { observer } from 'mobx-react-lite';
import tracker from '../../stores/tracker';
import state from '../../stores/state';
import { now as clockNow } from '../../eta/clock';
import type { TrackerState } from '../../eta/tracker';
import type { StreetRun } from '../../eta/streets';
import styles from './StatusCard.module.css';

const M_PER_MILE = 1609.344;

export const STATE_LABEL: Record<TrackerState, string> = {
  'not-started': 'NOT STARTED',
  'live': 'LIVE',
  'signal-lost': 'SIGNAL LOST',
  'detour': 'DETOUR',
  'finished': 'FINISHED'
};

export const formatDistance = (m: number): string => {
  const miles = m / M_PER_MILE;
  return miles < 0.1 ? `${Math.max(10, Math.round((m * 3.28084) / 10) * 10)} ft` : `${miles.toFixed(1)} mi`;
};

export const nextStreet = (runs: StreetRun[], mHigh: number): StreetRun | undefined =>
  runs.find((r) => r.startM > mHigh);

/** How long ago a fix arrived, in words. */
export const formatAge = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 90) return `${s} s ago`;
  const min = Math.round(s / 60);
  return min < 90 ? `${min} min ago` : `${Math.round(min / 60)} h ago`;
};

const message = (state: TrackerState | undefined): string => {
  switch (state) {
    case 'live':
      return '';
    case 'detour':
      return 'Santa took a short detour and will be back on the route soon.';
    case 'signal-lost':
      return "We lost Santa's signal. The sleigh is still out there. We'll update as soon as it comes back.";
    case 'finished':
      return 'The parade is over. Thanks for watching, and Merry Christmas!';
    default:
      return "The sleigh hasn't started yet. Check back when the parade begins.";
  }
};

export const StatusCard = observer(({ routeLength }: { routeLength: number }) => {
  const snap = tracker.snapshot;
  const text = message(snap?.state);
  const percent = snap ? Math.min(100, Math.round((snap.mHigh / routeLength) * 100)) : 0;
  const lastSeen =
    snap?.state === 'signal-lost' && snap.lastFixT !== undefined ? formatAge(clockNow() - snap.lastFixT) : '';
  const positionLabel = { demo: 'Demo replay', estimated: 'Estimated position', measured: '' }[state.positionKind];

  return (
    <div className={styles.card}>
      {text && <p className={styles.message}>{text}</p>}
      {lastSeen && (
        <p className={styles.caption} data-testid='last-seen'>
          Last seen {lastSeen}
        </p>
      )}
      {positionLabel && (
        <p className={styles.caption} data-testid='position-kind'>
          {positionLabel}
        </p>
      )}
      <div className={styles.row}>
        <div
          className={styles.progress}
          role='progressbar'
          aria-label='Route progress'
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className={styles.bar} style={{ width: `${percent}%` }} />
        </div>
        <span className={styles.caption}>{percent}% done</span>
      </div>
    </div>
  );
});
