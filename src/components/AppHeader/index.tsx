import React from 'react';
import '@esri/calcite-components/dist/components/calcite-icon';
import { Garland } from '../Festive/Garland';
import styles from '../Festive/Festive.module.css';

// Tiles repeat at natural aspect ratio and are clipped, so they cover ultrawide screens without stretching.
const TILES = 6;

export interface AppHeaderProps {
  /** Short state label shown in the status pill (e.g. LIVE). Hidden when empty. */
  statusLabel?: string;
  /** Countdown and clock line under the subtitle. */
  countdown?: React.ReactNode;
  children?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ statusLabel, countdown, children }) => (
  <header className={styles.header} slot='header' data-testid='app-header'>
    <div className={styles.avatar} aria-hidden='true'>
      <calcite-icon icon='star' scale='m'></calcite-icon>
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
      {countdown ? <div className={styles.subtitle}>{countdown}</div> : null}
    </div>
    <div className={styles.actions}>{children}</div>
    <div className={styles.garlandWrap}>
      {Array.from({ length: TILES }, (_, i) => (
        <Garland key={i} />
      ))}
    </div>
  </header>
);
