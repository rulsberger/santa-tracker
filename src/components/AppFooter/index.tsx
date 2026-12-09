import React from 'react';
import { observer } from 'mobx-react-lite';
import { Trees } from '../Festive/Trees';
import state from '../../stores/state';
import styles from '../Festive/Festive.module.css';

// Tiles repeat at natural aspect ratio and are clipped, so they cover ultrawide screens without stretching.
const TILES = 6;

export const AppFooter = observer(() => (
  <footer className={styles.footer} slot='footer' data-testid='app-footer'>
    <div className={styles.treesWrap}>
      {Array.from({ length: TILES }, (_, i) => (
        <Trees key={i} />
      ))}
    </div>
    <div className={styles.footerText}>
      <span>Estimated and unofficial. Follow the police escort and stay safe near the roadway.</span>
      <span>Powered by Esri • Fircrest, WA</span>
      {state.attribution && (
        <span className={styles.attribution} data-testid='map-attribution'>
          {state.attribution}
        </span>
      )}
    </div>
  </footer>
));
