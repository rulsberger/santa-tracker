import '@esri/calcite-components/dist/components/calcite-loader';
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

/** Pill shown while the next map view loads, so the switch never looks stuck. */
export const StageLoading: React.FC<{ label: string }> = ({ label }) => (
  <div className={styles.loading} role='status'>
    <calcite-loader inline scale='s' label={label}></calcite-loader>
    {label}
  </div>
);
