import { SCHEDULE, type NightId } from '../../data/schedule';
import styles from './ScheduleSummary.module.css';

/** Legend for the schedule view: which night is which neighborhood, in the same colors as the map routes. */
export const ScheduleSummary = () => (
  <section aria-labelledby='schedule-heading'>
    <h3 id='schedule-heading' className={styles.heading}>
      When does Santa come?
    </h3>
    <ul className={styles.list}>
      {(Object.keys(SCHEDULE.nights) as NightId[]).map((id) => {
        const night = SCHEDULE.nights[id];
        return (
          <li key={id} className={styles.item}>
            <span className={styles.swatch} style={{ background: night.color }} aria-hidden='true' />
            <span>
              <strong>{night.neighborhood}</strong>: {night.date}, after {SCHEDULE.startTime}
            </span>
          </li>
        );
      })}
    </ul>
    <p className={styles.hint}>Search your address on the map to see which night Santa visits your street.</p>
  </section>
);
