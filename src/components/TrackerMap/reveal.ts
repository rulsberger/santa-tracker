import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';
import { when } from 'mobx';
import readiness from '../../stores/readiness';

interface ViewElement extends HTMLElement {
  view?: { ready: boolean; updating: boolean };
}

const READY_CLASS = 'view-ready';
export const MAX_WAIT_MS = 1800;
/** Matches the opacity transition in `main.css`. */
export const FADE_MS = 800;
/** Dispatched on `document` when a map or scene has faded in. */
export const VIEW_REVEALED = 'santa-view-revealed';

/** A 3D scene can keep tile or terrain layers "updating" (and `goTo` pending) indefinitely, so settling is bounded. */
export const SETTLE_GRACE_MS = 3000;

/** Reports the view as drawn once its camera move has finished and it has stopped updating, or after the grace. */
export const reportSettled = (view: { updating: boolean } | undefined, cameraMove: Promise<unknown>): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const grace = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SETTLE_GRACE_MS);
  });
  const settled = cameraMove
    .catch((): void => undefined)
    .then(() => (view ? reactiveUtils.whenOnce(() => view.updating === false) : undefined));
  return Promise.race([settled, grace])
    .then(() => readiness.setViewDrawn())
    .catch((): void => undefined)
    .finally(() => clearTimeout(timer));
};

/**
 * Fades a map or scene element in (see `main.css`) once its first view has drawn, so switching 2D/3D shows the
 * stage backdrop and then eases in rather than flashing blank tiles. Only runs once per element, and never waits
 * longer than MAX_WAIT_MS in case a layer is slow or fails to load.
 */
export const revealWhenReady = (el: ViewElement): (() => void) => {
  if (el.classList.contains(READY_CLASS)) return () => undefined;
  let cancelled = false;

  // On first load the whole app gates the reveal (see stores/readiness.ts), including its own timeout.
  if (!readiness.revealed) {
    const stop = when(
      () => readiness.ready,
      () => {
        readiness.markRevealed();
        el.classList.add(READY_CLASS);
        document.dispatchEvent(new CustomEvent(VIEW_REVEALED));
      }
    );
    return stop;
  }

  const show = () => {
    if (!cancelled) {
      el.classList.add(READY_CLASS);
      document.dispatchEvent(new CustomEvent(VIEW_REVEALED));
    }
  };
  const timer = setTimeout(show, MAX_WAIT_MS);

  const whenDrawn = () => {
    reactiveUtils
      .whenOnce(() => el.view?.ready === true && el.view.updating === false)
      .then(show)
      .catch((): void => undefined);
  };
  el.addEventListener('arcgisViewReadyChange', whenDrawn);
  if (el.view?.ready) whenDrawn();

  return () => {
    cancelled = true;
    clearTimeout(timer);
    el.removeEventListener('arcgisViewReadyChange', whenDrawn);
  };
};
