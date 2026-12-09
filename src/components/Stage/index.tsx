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

/** Full-stage loader shown on first load until the app is ready; fades out and stops blocking input once revealed. */
export const StageGate: React.FC<{ label: string; open: boolean }> = ({ label, open }) => (
  <div
    className={`${styles.gate} ${open ? styles.gateOpen : ''}`}
    role='status'
    aria-hidden={open}
    data-testid='stage-gate'
  >
    <calcite-loader label={label} text={label}></calcite-loader>
  </div>
);

/** Pill shown while the next map view loads, so the switch never looks stuck. */
export const StageLoading: React.FC<{ label: string }> = ({ label }) => (
  <div className={styles.loading} role='status'>
    <calcite-loader inline scale='s' label={label}></calcite-loader>
    {label}
  </div>
);
