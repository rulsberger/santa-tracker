import React from 'react';
import { Garland } from '../Festive/Garland';
import styles from '../Festive/Festive.module.css';

// Tiles repeat at natural aspect ratio and are clipped, so they cover ultrawide screens without stretching.
const TILES = 6;

const santaUrl = `${import.meta.env.BASE_URL}images/santa-avatar.png`;

export interface AppHeaderProps {
  /** Short state label shown in the status pill (e.g. LIVE). Hidden when empty. */
  statusLabel?: string;
  children?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ statusLabel, children }) => (
  <header className={styles.header} slot='header' data-testid='app-header' data-status={statusLabel ? '' : undefined}>
    <div className={styles.avatar}>
      <img className={styles.badge} src={santaUrl} alt='' />
    </div>
    <div className={styles.titles}>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>Fircrest Santa Tracker</h1>
        {statusLabel ? (
          <span className={styles.chip} role='status' data-testid='live-chip'>
            <span className={styles.dot} aria-hidden='true'></span>
            {statusLabel}
          </span>
        ) : null}
      </div>
      <p className={styles.subtitle}>A community companion to the Fircrest Santa Sleigh Ride</p>
    </div>
    <div className={styles.actions}>{children}</div>
    <div className={styles.garlandWrap}>
      {Array.from({ length: TILES }, (_, i) => (
        <Garland key={i} />
      ))}
    </div>
  </header>
);
