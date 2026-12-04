import React from 'react';
import styles from './Stage.module.css';

/** Positioning context for the map and the overlay panel. The map fills it; overlays position against it. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className={styles.stage}>{children}</div>
);

/** One full-size map layer. Two can overlap briefly while the 2D/3D view switches. */
export const StageLayer: React.FC<{ children: React.ReactNode; inert?: boolean }> = ({ children, inert }) => (
  <div className={styles.layer} inert={inert}>
    {children}
  </div>
);
