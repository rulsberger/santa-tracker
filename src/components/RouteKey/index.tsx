import { BERRY, EVERGREEN, GOLD } from '../TrackerMap/layers';
import styles from './RouteKey.module.css';

const KEY = [
  { label: 'Next road', color: BERRY, style: 'solid' },
  { label: 'Santa is here', color: GOLD, style: 'solid' },
  { label: 'Coming up', color: GOLD, style: 'dashed' },
  { label: 'Passed', color: EVERGREEN, style: 'solid' }
] as const;

/** Legend for the live route colors on the map. */
export const RouteKey = () => (
  <ul className={styles.key} aria-label='Map key'>
    {KEY.map((item) => (
      <li key={item.label} className={styles.item}>
        <span className={styles.swatch} style={{ borderTop: `4px ${item.style} ${item.color}` }} aria-hidden='true' />
        {item.label}
      </li>
    ))}
  </ul>
);
