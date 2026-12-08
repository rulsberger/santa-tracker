## 1. State and toggle

- [x] 1.1 Add `followSanta` observable and `setFollowSanta` action to `src/stores/state.ts`; reset it when live starts or the view mode becomes 2D in `App`
- [x] 1.2 Create `src/components/FollowToggle/index.tsx` (`calcite-switch` labeled "Follow Santa", `observer`) with a CSS module
- [x] 1.3 Render `FollowToggle` at the top of the live `InfoSheet` content in `src/components/App/index.tsx`, only in the 3D view

## 2. Santa pointer and label

- [x] 2.1 In `TrackerMap/layers.ts`, add a 3D-only `point-3d` pointer/label graphic ("Santa", callout) to the live layer
- [x] 2.2 Move and hide it in lockstep with the sleigh in `applySnapshot` and `setActiveNight`

## 3. Follow camera

- [x] 3.1 Create `TrackerScene/follow.ts` with a heading unwrap helper and `startFollow` (reaction on `tracker.snapshot` and `followSanta`)
- [x] 3.2 Wire follow into `TrackerScene` (centered on Santa, heading from `routeHeading`, chase tilt, linear `goTo`, zoom preserved)
- [x] 3.3 Turn follow off on user pan/rotate/tilt and on night, show-all or home changes

## 4. 3D basemap choice

- [x] 4.1 Add `sceneBasemap` observable and action to `src/stores/state.ts`, defaulting to the best available option
- [x] 4.2 Offer the choice through a collapsed `arcgis-basemap-gallery` (bottom left above daylight, options filtered by configuration)
- [x] 4.3 In `TrackerScene`, keep the mesh layer in the scene and apply the choice in place (mesh visibility, basemap and ground)

## 5. Tests and docs

- [x] 5.1 Unit tests: state actions, `FollowToggle`, heading unwrap, and pointer visibility with the sleigh
- [x] 5.2 Update the e2e spec for the follow toggle in live 3D and the basemap chip
- [x] 5.3 Verify visually with `?demo=live` in 3D (follow on, drag to cancel, switch night, switch to 2D, switch basemaps with snow on)
- [x] 5.4 Update `README.md` Features and `.github/copilot-instructions.md` (Architecture, state)
- [x] 5.5 Run `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run test:e2e`, and format changed files
