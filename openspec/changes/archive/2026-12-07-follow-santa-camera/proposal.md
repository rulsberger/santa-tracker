## Why

In live mode the 3D sleigh is a plain cone that is easy to lose on a busy scene, and viewers must pan by hand to keep up as Santa drives. A "follow Santa" camera plus a clearly labeled pointer lets people watch the parade without touching the scene.

## What Changes

- Add a **Follow Santa** toggle switch to the "Where is Santa?" info sheet, shown only in live mode while the 3D view is active.
- When on, the 3D camera tracks the sleigh as it moves: the scene stays centered on Santa and the heading follows his direction of travel at a chase tilt.
- Manual pan, rotate or tilt by the viewer turns follow off automatically (the toggle reflects it), so the user is never fought for control.
- Add a **pointer and label** ("Santa") floating over the 3D sleigh so he is easier to find than the cone alone. The cone remains.
- Add a **3D basemap selector** chip in the 3D view so viewers can choose between Photorealistic (only when the Google mesh is configured), Streets 3D (OSM buildings over terrain) and Flat (OSM tiles). The photorealistic mesh is heavy to render, especially with the snow effect, and lighter options give a smoother experience on weaker devices. The current default is kept.
- The 2D map is unchanged. Follow is off by default and resets when live mode starts or the view returns to 2D.

## Capabilities

### New Capabilities

- `follow-santa-camera`: follow-mode toggle, 3D camera behavior, auto-disable on user navigation, and the 3D Santa pointer/label.
- `scene-basemap-choice`: viewer-selectable 3D basemap (photorealistic, streets 3D, flat), applied without rebuilding the scene.

### Modified Capabilities

<!-- none: no existing spec covers live-mode scene behavior -->

## Impact

- `src/stores/state.ts`: new `followSanta` observable + action.
- `src/components/App/index.tsx` and a new `FollowToggle` component in the info sheet (Calcite `calcite-switch`).
- `src/components/TrackerMap/layers.ts`: Santa pointer/label graphic (3D); `TrackerScene`: follow camera logic and basemap switching (`googleMesh.ts` reused); a new `BasemapChip` in the 3D map chips; `sceneBasemap` in `state.ts`.
- Tests under `tests/unit/` and the e2e spec; `README.md` and `.github/copilot-instructions.md` updates.
- No new dependencies. Reference implementation of heading-aligned camera: `geoxc-dangermond-preserve` (`RouteAnimatorAPI.ts`).
