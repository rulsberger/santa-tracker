import Point from '@arcgis/core/geometry/Point';
import { reaction } from 'mobx';
import state from '../../stores/state';
import tracker from '../../stores/tracker';
import { routeHeading } from '../TrackerMap/layers';
import type { Route } from '../../eta/route';

/** Looks ahead along the route from behind and above, rather than straight down. */
export const CHASE_TILT = 65;
/** Camera distance while following; close enough to see the houses Santa drives past. Zooming cancels follow. */
export const FOLLOW_SCALE = 1200;
/** Matches the tracker's refresh, so each move finishes as the next one starts and the camera glides. */
const MOVE_MS = 1000;

/** The heading equivalent to `target` that is nearest `current`, so the camera never spins the long way past north. */
export const unwrapHeading = (current: number, target: number) =>
  current + ((((target - current) % 360) + 540) % 360) - 180;

/**
 * Keeps the 3D camera on the sleigh, facing its direction of travel, while `state.followSanta` is on. Any viewer
 * gesture turns follow off. The camera moves made here are not gestures, so they never turn it off. Returns a disposer.
 */
export const startFollow = (view: __esri.SceneView, getRoute: () => Route): (() => void) => {
  const follow = () => {
    const snap = tracker.snapshot;
    if (!state.followSanta || !view.ready || !snap?.snapped) return;
    const heading = unwrapHeading(view.camera.heading, routeHeading(getRoute(), snap.mHigh));
    view
      .goTo(
        {
          target: new Point({ longitude: snap.snapped.lon, latitude: snap.snapped.lat }),
          heading,
          tilt: CHASE_TILT,
          scale: FOLLOW_SCALE
        },
        { duration: MOVE_MS, easing: 'linear' }
      )
      .catch(() => {
        /* superseded by the next move or by the viewer; nothing to do */
      });
  };
  const stopFollow = () => {
    if (state.followSanta) state.setFollowSanta(false);
  };

  const dispose = reaction(() => [state.followSanta, tracker.snapshot], follow, { fireImmediately: true });
  const gestures = (['drag', 'mouse-wheel', 'key-down'] as const).map((type) => view.on(type, stopFollow));
  const interacting = view.watch('interacting', (now: boolean) => now && stopFollow());
  return () => {
    dispose();
    gestures.forEach((g) => g.remove());
    interacting.remove();
  };
};
