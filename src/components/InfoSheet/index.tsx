import React, { useId, useState } from 'react';
import styles from './InfoSheet.module.css';

export type SheetSnap = 'peek' | 'half' | 'full';

const NEXT: Record<SheetSnap, SheetSnap> = { peek: 'half', half: 'full', full: 'peek' };

export interface InfoSheetProps {
  /** Heading shown at the top of the sheet; also names the region for screen readers. */
  heading: string;
  initialSnap?: SheetSnap;
  /** Drops the sheet to its peek height when this turns true (e.g. a map popup opens); the user can re-expand it. */
  collapse?: boolean;
  /** Stays fixed under the heading while the content scrolls. */
  pinned?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Overlay panel: a bottom sheet on phones (three snap heights) and a floating card
 * on wider screens. Layout is pure CSS; the snap state only affects the phone layout.
 */
export const InfoSheet: React.FC<InfoSheetProps> = ({
  heading,
  initialSnap = 'half',
  collapse = false,
  pinned,
  children
}) => {
  const [snap, setSnap] = useState<SheetSnap>(initialSnap);
  const [seenCollapse, setSeenCollapse] = useState(collapse);
  if (collapse !== seenCollapse) {
    setSeenCollapse(collapse);
    if (collapse) setSnap('peek');
  }
  const headingId = useId();
  const contentId = useId();

  return (
    <section className={styles.sheet} data-snap={snap} aria-labelledby={headingId} data-testid='info-sheet'>
      <button
        type='button'
        className={styles.handle}
        aria-expanded={snap !== 'peek'}
        aria-controls={contentId}
        aria-label={snap === 'full' ? 'Collapse panel' : 'Expand panel'}
        onClick={() => setSnap(NEXT[snap])}
      >
        <span className={styles.grip} aria-hidden='true' />
        <span className={styles.tabLabel} aria-hidden='true'>
          ▲ {heading}
        </span>
      </button>
      <h2 id={headingId} className={styles.heading}>
        {heading}
      </h2>
      {pinned ? <div className={styles.pinned}>{pinned}</div> : null}
      <div id={contentId} className={styles.content}>
        {children}
      </div>
    </section>
  );
};
