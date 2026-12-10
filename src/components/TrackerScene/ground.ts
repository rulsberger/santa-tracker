import Point from '@arcgis/core/geometry/Point';
import SpatialReference from '@arcgis/core/geometry/SpatialReference';

/** Minimum time between elevation queries; the ground under a walking Santa changes slowly. */
const QUERY_GAP_MS = 500;
/** Anything past this is a "no data" sentinel (~3e37) or a coarse-tile glitch, not real ground. */
const MAX_PLAUSIBLE_M = 9000;

/**
 * Tracks the ground elevation under a moving point. Asks the scene's elevation service (not the view's sampler, which
 * returns coarse tiles or "no data" while terrain streams in) at most every {@link QUERY_GAP_MS}, and keeps the last
 * good answer. `at(lon, lat, now)` returns it, or `undefined` until the first answer arrives.
 */
export const createGroundTracker = (view: __esri.SceneView) => {
  let ground: number | undefined;
  let askedAt = -Infinity;
  let pending = false;
  return {
    at(lon: number, lat: number, now: number): number | undefined {
      if (!pending && now - askedAt > QUERY_GAP_MS) {
        askedAt = now;
        pending = true;
        const point = new Point({ longitude: lon, latitude: lat, spatialReference: SpatialReference.WGS84 });
        view.map?.ground
          ?.queryElevation(point)
          .then((r) => {
            const z = (r.geometry as Point).z;
            if (z != null && Number.isFinite(z) && Math.abs(z) < MAX_PLAUSIBLE_M) ground = z;
          })
          .catch((): void => undefined)
          .finally(() => (pending = false));
      }
      return ground;
    }
  };
};
