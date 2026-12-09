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

/** Extra lines the loader cycles through while a 3D scene is still sharpening, which takes a while. */
export const SCENE_WAIT_MESSAGES = [
  'Smoothing out the snowy hills…',
  'Hanging lights on every rooftop…',
  'Counting the chimneys on Santa’s route…',
  'Giving Rudolph’s nose a polish…',
  'Sweeping snow off the streets…',
  'Almost there. The elves are checking the map twice…'
];
const ROTATE_MS = 3500;

/** The stage's own message first, then each extra line in turn; restarts whenever the stage message changes. */
const useRotatingLabel = (label: string, extra: string[] | undefined, paused: boolean) => {
  const [step, setStep] = React.useState({ label, index: 0 });
  React.useEffect(() => {
    if (!extra?.length || paused) return;
    const id = setInterval(
      () => setStep((s) => ({ label, index: s.label === label ? (s.index + 1) % (extra.length + 1) : 1 })),
      ROTATE_MS
    );
    return () => clearInterval(id);
  }, [label, extra, paused]);
  const index = step.label === label ? step.index : 0;
  return index === 0 || !extra ? label : extra[index - 1];
};

/**
 * Full-stage loading screen: a progress bar driven by the real load stages with a reindeer team and sleigh
 * running along it. The motion is a CSS transform transition, so it keeps moving while the page is busy
 * rendering the 3D scene. Fades out and stops blocking input once revealed. `rotate` lists extra lines to cycle
 * through while the stage message stays the same for a long time.
 */
export const StageGate: React.FC<{ label: string; progress: number; open: boolean; rotate?: string[] }> = ({
  label,
  progress,
  open,
  rotate
}) => {
  const value = open ? 1 : Math.min(1, Math.max(progress, 0.06));
  const shown = useRotatingLabel(label, rotate, open);
  return (
    <div
      className={`${styles.gate} ${open ? styles.gateOpen : ''}`}
      role='status'
      aria-hidden={open}
      data-testid='stage-gate'
    >
      <div className={styles.gateBody}>
        <p className={styles.gateLabel} key={shown}>
          {shown}
        </p>
        <div
          className={styles.track}
          role='progressbar'
          aria-label='Loading'
          aria-valuenow={Math.round(value * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={styles.fillClip} style={{ transform: `translateX(${(value - 1) * 100}%)` }}>
            <div className={styles.stripes} style={{ transform: `translateX(${(1 - value) * 100}%)` }}></div>
          </div>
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
