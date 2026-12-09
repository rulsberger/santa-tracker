## Why

On first load the map or scene fades in after a 1.8 s backstop, often before the initial camera move has finished or Santa is ready, so users see a partial render that then redraws and jumps. Nothing tells them the app is still preparing.

## What Changes

- Add a full-stage progress-bar loader (reindeer and sleigh running along the bar, stage-tied and rotating messages) shown on first load and on every 2D/3D switch until the incoming view is ready, then faded out.
- Make 3D wait for terrain and for the Google mesh to go idle, and skip OSM tiles under the mesh.
- Define "ready" as: active view drawn and idle, initial fit/tilt camera move settled, and (live mode only) the Santa model loaded or failed plus a first tracker snapshot.
- Hold the views hidden under the overlay until ready, so there is no visible render-then-redraw.
- Cap the wait (about 10 s 2D, 20 s 3D), after which the app reveals anyway (Santa falls back to the cone).
- Replace the `StageLoading` pill with the same loader on 2D/3D switches; the leaving layer and cross-fade stay.

## Capabilities

### New Capabilities
- `initial-load-gate`: First-load loader overlay and the readiness conditions that gate revealing the map or scene.

### Modified Capabilities

## Impact

- `src/stores/` (new readiness store), `src/components/App`, `src/components/Stage`, `src/components/TrackerMap` and `TrackerScene` (report drawn/settled), `TrackerScene/santaNode.ts` (report loaded or failed), `TrackerMap/reveal.ts`.
- Tests: new store unit tests, component tests, and an e2e check that the loader disappears.
- Docs: `README.md` features and `.github/copilot-instructions.md` architecture and state sections.
- No new dependencies.
