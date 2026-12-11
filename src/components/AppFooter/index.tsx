import React from 'react';
import { observer } from 'mobx-react-lite';
import { Trees } from '../Festive/Trees';
import state from '../../stores/state';
import { policeBadgeUrl } from '../../policeBadge';
import styles from '../Festive/Festive.module.css';

// Tiles repeat at natural aspect ratio and are clipped, so they cover ultrawide screens without stretching.
const TILES = 6;
const counting = Boolean(import.meta.env.VITE_GOATCOUNTER_CODE) && import.meta.env.PROD;

export const AppFooter = observer(() => (
  <footer className={styles.footer} slot='footer' data-testid='app-footer'>
    <div className={styles.treesWrap}>
      {Array.from({ length: TILES }, (_, i) => (
        <Trees key={i} />
      ))}
    </div>
    <div className={styles.footerText}>
      <img
        className={styles.creditBadge}
        src={policeBadgeUrl}
        alt='Fircrest Police Department badge'
        data-testid='police-credit'
      />
      {state.attribution && (
        <span className={styles.attribution} data-testid='map-attribution'>
          {state.attribution}
        </span>
      )}
      <span className={styles.disclaimer}>
        Estimated and unofficial. Thank you to the Fircrest Police Department for putting on the Santa Sleigh Ride!
        Please watch from a safe spot away from the street.{counting && ' We count visits, nothing personal.'}
      </span>
    </div>
  </footer>
));
