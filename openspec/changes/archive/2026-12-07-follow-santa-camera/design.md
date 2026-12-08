## Context

Live mode draws the sleigh as a graphic in `buildNightsContent` (`TrackerMap/layers.ts`), updated from `tracker.snapshot` (`snapped` lon/lat, `mHigh` chainage). Direction comes from `routeHeading(route, mHigh)`, read from the route so it cannot spin while stopped. `TrackerScene` re-frames with `goTo` when night, mode or home changes. The "Where is Santa?" `InfoSheet` is rendered in `App`, which also knows the active view mode. See proposal.md for motivation.

The reference app `geoxc-dangermond-preserve` (`RouteAnimatorAPI.ts`) sets the camera heading to the azimuth toward a look-ahead point with a high tilt, then assigns `view.camera` directly or uses `goTo` with linear easing. We reuse the idea but take the heading from the route bearing we already have.

## Goals / Non-Goals

**Goals:**
- Follow camera in the 3D scene, driven by the tracker snapshot, with no extra data source.
- Shared state so the toggle and the scene agree.
- A labeled pointer that stays legible at any zoom.

**Non-Goals:**
- Any follow or pointer behavior in the 2D map.
- Animated sleigh model, extra smoothing of the snapped position, or a free-look "cockpit" mode.

## Decisions

1. **State in `state.ts`**: `followSanta` observable plus `setFollowSanta` action (registered in `makeObservable`), reset to false in `App` when live starts or the view mode becomes 2D. Alternative: scene-local state; rejected because the toggle lives in the info sheet outside the scene.

2. **Follow logic in `TrackerScene/follow.ts`**: `startFollow(view, getRoute)` reacts to `tracker.snapshot` while `followSanta` is on and calls `view.goTo({ target: sleighPoint, heading, tilt: CHASE_TILT }, { duration, easing: 'linear' })`. Heading is `routeHeading(route, mHigh)` with the shortest-angle delta applied so the view never spins the long way across the 0/360 wrap. Alternative: assign `view.camera` every tick as the reference does; rejected as jumpy at low snapshot rates and it would reset the viewer's zoom.

3. **Detect user navigation**: watch `view.interacting` (plus wheel/keydown on the element) rather than camera changes, because follow's own `goTo` also changes the camera. A user interaction while following sets `followSanta = false`. Alternative: compare the camera to the last programmatic target; rejected as fragile.

4. **Reset on framing changes**: the existing framing effect (night, showAll, home) sets `followSanta = false` before its `goTo`, so it cannot fight the follow logic.

5. **Pointer and label**: a second graphic in the live 3D layer, moved with the sleigh in `applySnapshot` and hidden in lockstep, using a `point-3d` symbol with a "Santa" text layer, `verticalOffset` and a line callout (same pattern as `routeLabel`) so it keeps a constant screen size above the cone. Alternative: a DOM overlay positioned from `view.toScreen`; rejected because it needs per-frame sync and breaks under the 2D/3D cross-fade. The 2D graphic set is unchanged.

6. **UI**: new `FollowToggle` component (`calcite-switch` + label, `observer`) rendered at the top of the live `InfoSheet` content, above `StatusCard`, only when the view mode is 3D.

7. **3D basemap choice**: `sceneBasemap` (`'photorealistic' | 'streets' | 'flat'`) in `state.ts`, defaulting to the best available option. `TrackerScene` keeps the mesh layer (when configured) in the scene and reacts to the choice by toggling `mesh.visible` and swapping `map.basemap` (`'osm-3d'` for streets, `osmBasemap()` for photorealistic and flat) and `map.ground` (`'world-elevation'` with a key, empty ground for flat), so routes, sleigh and camera are untouched and nothing rebuilds. The selector is the Esri `arcgis-basemap-gallery` in a collapsed `arcgis-expand` above the daylight control at the bottom left of the 3D view (phone and desktop), listing only the available options. The mesh only loads while visible, which is what lowers the rendering cost. Alternative: rebuild the scene per choice; rejected because it causes the white flash the shared night builder avoids. Alternative: auto-select a lighter basemap while snowing; deferred, the viewer can choose.

## Risks / Trade-offs

- [`goTo` interrupted by the next snapshot, causing stutter] → Use a duration no longer than the snapshot interval and ignore the interrupted-promise rejection, as existing code does.
- [`view.interacting` not firing for keyboard or wheel zoom] → Also listen for wheel/keydown on the view element; verify manually with `?demo=live`.
- [Heading wrap-around at 0/360] → Unwrap relative to the current heading before `goTo`; unit-tested.
- [Follow `goTo` resets a zoom the viewer chose] → Pass only target, heading and tilt, so scale is preserved.
- [Hidden mesh tiles still cached or loading] → Set `visible = false` so the layer stops fetching and drawing; confirm in DevTools network during verification.
- [Swapping ground and basemap can briefly blank the scene] → Swap both in one tick and keep routes in their own layers above the basemap.
