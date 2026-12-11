import Point from '@arcgis/core/geometry/Point';
import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import { SANTA_BADGE_ROLE } from '../TrackerMap/layers';
import { smoothedSleigh } from '../../stores/glide';
import state from '../../stores/state';

/** Map scale the badge click zooms to: closer than the route overview, farther than the follow camera. */
const BADGE_ZOOM_SCALE = 1500;

/** Clicking Santa's name badge flies the camera to his current position. Returns a disposer. */
export const startBadgeClick = (view: __esri.SceneView): (() => void) => {
  const handle = view.on('click', (event) => {
    view
      .hitTest(event)
      .then(({ results }) => {
        const hit = results.some((r) => r.type === 'graphic' && r.graphic.attributes?.role === SANTA_BADGE_ROLE);
        const pos = hit ? smoothedSleigh(performance.now()) : undefined;
        if (!pos) return;
        event.stopPropagation();
        state.setFollowSanta(false);
        const target = new Point({ longitude: pos.lon, latitude: pos.lat, spatialReference: SpatialReference.WGS84 });
        return view.goTo({ target, scale: BADGE_ZOOM_SCALE }, { duration: 800 });
      })
      .catch((): void => undefined);
  });
  return () => handle.remove();
};
