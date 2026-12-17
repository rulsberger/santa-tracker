import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import state from '../../stores/state';
import readiness from '../../stores/readiness';
import { trackEvent } from '../../analytics';
import { policeBadgeUrl } from '../../policeBadge';
import styles from './HelpDialog.module.css';

import '@esri/calcite-components/dist/components/calcite-dialog';
import '@esri/calcite-components/dist/components/calcite-button';

export const HELP_SEEN_KEY = 'santa.helpSeen';

const seenBefore = () => {
  try {
    return localStorage.getItem(HELP_SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

const rememberSeen = () => {
  try {
    localStorage.setItem(HELP_SEEN_KEY, '1');
  } catch {
    /* storage unavailable; the dialog just opens again next visit */
  }
};

/** "?" chip that reopens the instructions. Rendered inside MapChips. */
export const HelpButton = () => (
  <button
    type='button'
    className={styles.button}
    aria-label='How to use the Santa Tracker'
    onClick={() => {
      trackEvent('help-open');
      state.setHelpOpen(true);
    }}
  >
    ?
  </button>
);

/** Welcome and instructions. Opens by itself on a first visit, once the loader has lifted. */
export const HelpDialog = observer(() => {
  const revealed = readiness.revealed;
  useEffect(() => {
    if (revealed && !seenBefore()) state.setHelpOpen(true);
  }, [revealed]);

  const close = () => {
    rememberSeen();
    state.setHelpOpen(false);
  };

  return (
    <calcite-dialog
      open={state.helpOpen || undefined}
      modal
      heading='Welcome, Santa spotters!'
      scale='s'
      width-scale='s'
      oncalciteDialogClose={close}
      className={styles.dialog}
    >
      <div className={styles.body}>
        <section className={styles.partner} data-testid='help-police'>
          <img className={styles.partnerBadge} src={policeBadgeUrl} alt='Fircrest Police Department badge' />
          <p>
            <strong>Thank you, Fircrest Police Department!</strong> Santa comes down our streets because of the Sleigh
            Ride you put on for the community. This map is an unofficial, just-for-fun way for neighbors to follow
            along.
          </p>
        </section>
        <section>
          <h3>Find your street</h3>
          <p>
            Type your address into the <strong>search box</strong> on the map. Santa&rsquo;s elves will check his route
            and tell you which night he visits and about when he gets to your street. Then go to the window, or the
            porch, and wave!
          </p>
        </section>
        <section>
          <h3>The times are guesses</h3>
          <p>
            Every time you see is an <strong>estimate</strong>, never a promise. Santa waves, stops for cookies and
            loves to chat, so he might show up a little early or a little late. Come outside a bit before your time so
            you don&rsquo;t miss him.
          </p>
        </section>
        <section>
          <h3>How do the elves guess?</h3>
          <p>
            They start with the route and the night&rsquo;s start time, then guess that the sleigh rolls along at a slow
            parade pace, about 5 miles an hour (a brisk walk), so each night takes around three hours. Add that up along
            the road to your street and you get a time, shown as a half-hour window. That is a rough guess from the
            elves, not from the police or the city, so please don&rsquo;t plan anything important around it.
          </p>
        </section>
        <section>
          <h3>On the big night</h3>
          <p>
            We plan to show you where Santa is <em>right now</em>, moving along the map as he goes. The elves will keep
            checking how fast the sleigh is really going and fix your time to match, so the times should get better as
            the night goes on.
          </p>
          <p>
            But the elves are still practicing their Christmas logistics and working the bugs out of this map, so Santa
            may not leave at exactly 5:30 and the map may hiccup. Once he is on his way, the times will catch up to him.
          </p>
        </section>{' '}
        <section>
          <h3>Look around</h3>
          <p>
            Tap <strong>North End</strong> or <strong>South End</strong> to see each night&rsquo;s route, and{' '}
            <strong>2D</strong> or <strong>3D</strong> to fly over town. Tap <strong>?</strong> any time to read this
            again.
          </p>
        </section>
        <p className={styles.fine}>
          This is an unofficial, just-for-fun community project. Santa and the Fircrest Police will be driving down the
          streets on the route, so please watch for the sleigh from a safe spot away from the street.
        </p>
      </div>
      <calcite-button slot='footer-end' width='full' onClick={close}>
        Let&rsquo;s go find Santa!
      </calcite-button>
    </calcite-dialog>
  );
});
