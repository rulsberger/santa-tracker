import React, { useEffect, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Trees } from '../Festive/Trees';
import state from '../../stores/state';
import { policeBadgeUrl } from '../../policeBadge';
import styles from '../Festive/Festive.module.css';

import '@esri/calcite-components/dist/components/calcite-dialog';

// Tiles repeat at natural aspect ratio and are clipped, so they cover ultrawide screens without stretching.
const TILES = 6;
const counting = Boolean(import.meta.env.VITE_GOATCOUNTER_CODE) && import.meta.env.PROD;

/** One tiny line that glides sideways when it does not fit; tapping it opens the full text. */
const Attribution = observer(() => {
  const [open, setOpen] = useState(false);
  const text = state.attribution;
  const box = useRef<HTMLButtonElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current;
    const inner = line.current;
    if (!el || !inner) return;
    const measure = () => {
      const shift = Math.max(0, inner.scrollWidth - el.clientWidth);
      el.style.setProperty('--shift', `-${shift}px`);
      el.style.setProperty('--scroll-time', `s`);
      el.dataset.overflowing = shift > 0 ? '' : undefined;
      if (shift <= 0) delete el.dataset.overflowing;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);
  if (!text) return null;
  return (
    <>
      <button
        ref={box}
        type='button'
        className={styles.attribution}
        data-testid='map-attribution'
        aria-label='Map data sources'
        onClick={() => setOpen(true)}
      >
        <span ref={line} className={styles.attributionLine}>
          {text}
        </span>
      </button>
      <calcite-dialog
        open={open || undefined}
        modal
        heading='Map data sources'
        scale='s'
        width-scale='s'
        oncalciteDialogClose={() => setOpen(false)}
      >
        <p className={styles.attributionFull}>{text}</p>
      </calcite-dialog>
    </>
  );
});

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
      <div className={styles.footerCopy}>
        <Attribution />
        <span className={styles.disclaimer}>
          <span className={styles.disclaimerFull}>
            Estimated and unofficial. Thank you to the Fircrest Police Department for putting on the Santa Sleigh Ride!
            Please watch from a safe spot away from the street.
          </span>
          <span className={styles.disclaimerShort}>
            Unofficial times. Thanks, Fircrest Police, for the Sleigh Ride! Please watch from a safe spot.
          </span>
          {counting && ' We count visits, nothing personal.'}
        </span>
      </div>
    </div>
  </footer>
));
