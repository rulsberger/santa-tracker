import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';
import { when } from 'mobx';
import readiness from '../../stores/readiness';
import { hasApiKey } from './layers';
import { meshConfigured } from '../TrackerScene/meshConfig';

interface ViewElement extends HTMLElement {
  view?: {
    ready: boolean;
    updating: boolean;
    allLayerViews?: { some: (fn: (lv: { updating: boolean; layer: { type: string } }) => boolean) => boolean };
  };
}

const READY_CLASS = 'view-ready';
export const MAX_WAIT_MS = 15000;
/** Fired on a 2D map element once it is ready, framed on the route and settled. */
const DRAWN_EVENT = 'santa-view-drawn';
/** A 3D switch waits for terrain and then the mesh tiles to refine, so it is allowed much longer. */
export const SCENE_MAX_WAIT_MS = 20000;
/** How long the streamed Google mesh must stay idle before the scene counts as sharp. */
const MESH_QUIET_MS = 1000;

/** The terrain layer view appears only once the view is ready, so a missing one counts as still loading. */
const terrainLoaded = (view: NonNullable<ViewElement['view']>) =>
  !hasApiKey() ||
  (view.allLayerViews?.some((lv) => lv.layer.type === 'elevation') === true &&
    view.allLayerViews.some((lv) => lv.layer.type === 'elevation' && lv.updating) === false);

/** Matches the opacity transition in `main.css`. */
export const FADE_MS = 800;
/** Dispatched on `document` when a map or scene has faded in. */
export const VIEW_REVEALED = 'santa-view-revealed';

/** A 3D scene can keep tile or terrain layers "updating" (and `goTo` pending) indefinitely, so settling is bounded. */
export const SETTLE_GRACE_MS = 3000;

const meshBusy = (view: NonNullable<ViewElement['view']>) =>
  view.allLayerViews?.some((lv) => lv.layer.type === 'integrated-mesh-3dtiles') !== true ||
  view.allLayerViews.some((lv) => lv.layer.type === 'integrated-mesh-3dtiles' && lv.updating);

/**
 * A scene is settled once its terrain has loaded and the streamed mesh has been idle for a short quiet period
 * (tile loads arrive in bursts). The callers cap the total wait, since the mesh can stay busy for a long time.
 */
const whenSceneSettled = async (el: ViewElement) => {
  await reactiveUtils.whenOnce(() => el.view?.ready === true && terrainLoaded(el.view));
  if (!(meshConfigured() && hasApiKey())) return;
  for (;;) {
    await reactiveUtils.whenOnce(() => el.view != null && !meshBusy(el.view));
    await new Promise((resolve) => setTimeout(resolve, MESH_QUIET_MS));
    if (el.view && !meshBusy(el.view)) return;
  }
};

/** Reports the first view as drawn once its camera move has finished and it has stopped updating, or after the grace. */
export const reportSettled = (
  view: { updating: boolean } | undefined,
  cameraMove: Promise<unknown>,
  el?: HTMLElement
): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const grace = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, SETTLE_GRACE_MS);
  });
  const settled = cameraMove
    .catch((): void => undefined)
    .then(() => (view ? reactiveUtils.whenOnce(() => view.updating === false) : undefined));
  return Promise.race([settled, grace])
    .then(() => {
      readiness.setViewDrawn();
      if (el) {
        el.dataset.drawn = 'true';
        el.dispatchEvent(new Event(DRAWN_EVENT));
      }
    })
    .catch((): void => undefined)
    .finally(() => clearTimeout(timer));
};

/** The 3D version of reportSettled: terrain loaded plus the mesh settle time (its `view.updating` never idles). */
export const reportSceneSettled = (el: ViewElement): Promise<void> =>
  whenSceneSettled(el)
    .then(() => readiness.setViewDrawn())
    .catch((): void => undefined);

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

  const scene = el.tagName === 'ARCGIS-SCENE';
  const show = () => {
    // Late settle promises must not announce a second reveal, which would open the loader for a different view.
    if (!cancelled && !el.classList.contains(READY_CLASS)) {
      el.classList.add(READY_CLASS);
      document.dispatchEvent(new CustomEvent(VIEW_REVEALED));
    }
  };
  const timer = setTimeout(show, scene ? SCENE_MAX_WAIT_MS : MAX_WAIT_MS);

  const whenDrawn = () => {
    // A map is shown once it is framed and settled (the same moment the first-load gate watches); a scene once its
    // terrain and mesh are sharp and, in live mode, the Santa model is in place.
    const drawn = new Promise<void>((resolve) => {
      if (el.dataset.drawn) resolve();
      else el.addEventListener(DRAWN_EVENT, () => resolve(), { once: true });
    });
    const ready = scene ? whenSceneSettled(el).then(() => when(() => !readiness.santaPending)) : drawn;
    ready.then(show).catch((): void => undefined);
  };
  el.addEventListener('arcgisViewReadyChange', whenDrawn);
  if (el.view?.ready) whenDrawn();

  return () => {
    cancelled = true;
    clearTimeout(timer);
    el.removeEventListener('arcgisViewReadyChange', whenDrawn);
  };
};
