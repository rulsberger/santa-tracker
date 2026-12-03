import React from 'react';
import styles from './Stage.module.css';

/** Positioning context for the map and the overlay panel. The map fills it; overlays position against it. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className={styles.stage}>{children}</div>
);
