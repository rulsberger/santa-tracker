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

/**
 * Full-stage first-load screen: a progress bar driven by the real load stages with a reindeer team and sleigh
 * running along it. The motion is a CSS transform transition, so it keeps moving while the page is busy
 * rendering the 3D scene. Fades out and stops blocking input once revealed.
 */
export const StageGate: React.FC<{ label: string; progress: number; open: boolean }> = ({ label, progress, open }) => {
  const value = open ? 1 : Math.min(1, Math.max(progress, 0.04));
  return (
    <div
      className={`${styles.gate} ${open ? styles.gateOpen : ''}`}
      role='status'
      aria-hidden={open}
      data-testid='stage-gate'
    >
      <div className={styles.gateBody}>
        <p className={styles.gateLabel}>{label}</p>
        <div
          className={styles.track}
          role='progressbar'
          aria-label='Loading'
          aria-valuenow={Math.round(value * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={styles.fill} style={{ transform: `scaleX(${value})` }}></div>
          <div className={styles.runner} style={{ transform: `translateX(${(value - 1) * 100}%)` }} aria-hidden='true'>
            <div className={styles.team}>
              <span className={styles.sleigh}>🛷</span>
              <span className={styles.deer}>🦌</span>
              <span className={styles.deer}>🦌</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
