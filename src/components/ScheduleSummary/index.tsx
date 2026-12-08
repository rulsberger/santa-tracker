import { SCHEDULE, type NightId } from '../../data/schedule';
import styles from './ScheduleSummary.module.css';

/** The schedule view's card: a prompt to look up an address, then which night is which neighborhood. */
export const ScheduleSummary = () => (
  <section aria-label='When does Santa come?'>
    <p className={styles.prompt}>
      Enter your address in the search box on the map to see when Santa passes your street.
    </p>
    <ul className={styles.list}>
      {(Object.keys(SCHEDULE.nights) as NightId[]).map((id) => {
        const night = SCHEDULE.nights[id];
        return (
          <li key={id} className={styles.item}>
            <span className={styles.swatch} style={{ background: night.color }} aria-hidden='true' />
            <span>
              <strong>{night.neighborhood}</strong>: {night.date}, after {night.startTime}
            </span>
          </li>
        );
      })}
    </ul>
  </section>
);
