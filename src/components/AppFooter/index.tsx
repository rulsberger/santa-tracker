import React from 'react';
import { observer } from 'mobx-react-lite';
import state from '../../stores/state';
import { Trees } from '../Festive/Trees';
import styles from '../Festive/Festive.module.css';

// Tiles repeat at natural aspect ratio and are clipped, so they cover ultrawide screens without stretching.
const TILES = 6;

export const AppFooter: React.FC = observer(() => (
  <footer className={styles.footer} slot='footer' data-testid='app-footer'>
    <div className={styles.treesWrap}>
      {Array.from({ length: TILES }, (_, i) => (
        <Trees key={i} />
      ))}
    </div>
    <div className={styles.footerText}>
      <span>Estimated and unofficial. Follow the police escort and stay safe near the roadway.</span>
      <span>Powered by Esri • Fircrest, WA</span>
      {state.mapAttribution && (
        <details className={styles.credits}>
          <summary>Map data &amp; sources</summary>
          <p>{state.mapAttribution}</p>
        </details>
      )}
    </div>
  </footer>
));
