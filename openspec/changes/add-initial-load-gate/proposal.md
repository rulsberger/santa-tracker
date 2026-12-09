## Why

On first load the map or scene fades in after a 1.8 s backstop, often before the initial camera move has finished or Santa is ready, so users see a partial render that then redraws and jumps. Nothing tells them the app is still preparing.

## What Changes

- Add a full-stage `calcite-loader` overlay shown on first load until the app is fully ready, then faded out.
- Define "ready" as: active view drawn and idle, initial fit/tilt camera move settled, and (live mode only) the Santa model loaded or failed plus a first tracker snapshot.
- Hold the views hidden under the overlay until ready, so there is no visible render-then-redraw.
- Cap the wait at about 10 s, after which the app reveals anyway (Santa falls back to the cone).
- Keep the existing 2D/3D switch behavior (the `StageLoading` pill and the leaving layer) unchanged.

## Capabilities

### New Capabilities
- `initial-load-gate`: First-load loader overlay and the readiness conditions that gate revealing the map or scene.

### Modified Capabilities

## Impact

- `src/stores/` (new readiness store), `src/components/App`, `src/components/Stage`, `src/components/TrackerMap` and `TrackerScene` (report drawn/settled), `TrackerScene/santaNode.ts` (report loaded or failed), `TrackerMap/reveal.ts`.
- Tests: new store unit tests, component tests, and an e2e check that the loader disappears.
- Docs: `README.md` features and `.github/copilot-instructions.md` architecture and state sections.
- No new dependencies.
