import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';

interface ViewElement extends HTMLElement {
  view?: { ready: boolean; updating: boolean };
}

const READY_CLASS = 'view-ready';
export const MAX_WAIT_MS = 1800;
/** Matches the opacity transition in `main.css`. */
export const FADE_MS = 800;
/** Dispatched on `document` when a map or scene has faded in. */
export const VIEW_REVEALED = 'santa-view-revealed';

/**
 * Fades a map or scene element in (see `main.css`) once its first view has drawn, so switching 2D/3D shows the
 * stage backdrop and then eases in rather than flashing blank tiles. Only runs once per element, and never waits
 * longer than MAX_WAIT_MS in case a layer is slow or fails to load.
 */
export const revealWhenReady = (el: ViewElement): (() => void) => {
  if (el.classList.contains(READY_CLASS)) return () => undefined;
  let cancelled = false;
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
