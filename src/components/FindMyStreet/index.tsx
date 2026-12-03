import { observer } from 'mobx-react-lite';
import tracker from '../../stores/tracker';
import type { TrackerSnapshot } from '../../eta/tracker';
import { etaRange, formatEta } from '../../eta/eta';
import type { Stop } from '../../demo/demo';
import styles from './FindMyStreet.module.css';

export const describeStop = (stop: Stop, stops: Stop[], snap: TrackerSnapshot | undefined): string => {
  if (!snap || snap.state === 'not-started') {
    return `Santa hasn't started yet. ${stop.label} is stop ${stops.indexOf(stop) + 1} of ${stops.length}.`;
  }
  if (snap.state === 'finished' || snap.mHigh > stop.m + 25) return `Santa has already passed ${stop.label}.`;
  if (snap.state === 'signal-lost') return "We lost Santa's signal, so we can't estimate right now.";
  if (stop.m - snap.mHigh < 100) return `Santa is at ${stop.label} right now!`;

  const away = stops.filter((s) => s.m > snap.mHigh && s.m <= stop.m).length;
  const stopsAway = away === 1 ? 'Next stop!' : `${away} stops away.`;
  return `Santa should reach ${stop.label} in ${formatEta(etaRange(stop.m - snap.mHigh, snap.pace))}. ${stopsAway}`;
};

/** Pick a street (chip or map tap) and see a rough arrival range. */
export const FindMyStreet = observer(({ stops }: { stops: Stop[] }) => {
  const selected = stops.find((s) => s.id === tracker.selectedStopId);

  return (
    <section className={styles.section} aria-labelledby='find-street'>
      <h3 id='find-street' className={styles.heading}>
        Find my street
      </h3>
      <div className={styles.chips} role='group' aria-label='Streets on the route'>
        {stops.map((s) => (
          <button
            key={s.id}
            type='button'
            className={styles.chip}
            aria-pressed={s.id === selected?.id}
            onClick={() => tracker.selectStop(s.id === selected?.id ? undefined : s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <p className={styles.result} aria-live='polite'>
        {selected ? describeStop(selected, stops, tracker.snapshot) : 'Choose your street, or tap a stop on the map.'}
      </p>
    </section>
  );
});
