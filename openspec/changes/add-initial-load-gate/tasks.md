## 1. Readiness store

- [x] 1.1 Add `src/stores/readiness.ts` with observable flags, action setters, `reset`, and computed `ready` (live and 3D conditions, timeout override)
- [x] 1.2 Add `tests/unit/stores/readiness.test.ts` covering base, live 2D, live 3D, Santa failure and timeout cases

## 2. Report readiness from views

- [x] 2.1 In `TrackerMap`, set `viewDrawn`/`cameraSettled` after the initial `goTo` resolves and `updating` is false
- [x] 2.2 Do the same in `TrackerScene` (including tilt)
- [x] 2.3 In `santaNode.ts`, set `santaSettled` on model load success or failure
- [x] 2.4 Set `trackerReady` on the first tracker snapshot

## 3. Reveal and overlay

- [x] 3.1 Gate the first `.view-ready` in `reveal.ts` on the store's `ready`, leaving the switch path unchanged
- [x] 3.2 Add the full-stage loader overlay to `Stage` and render it from `App` while not ready, with a fade-out
- [x] 3.3 Start the 10 s timeout on mount and clear it on ready

## 4. Verify and document

- [x] 4.1 Add component tests for the overlay and update `reveal`/`App` tests
- [x] 4.2 Add an e2e check that the loader disappears and the map is visible
- [x] 4.3 Verify live 2D, live 3D and schedule mode visually, and confirm 2D/3D switching is unchanged
- [x] 4.4 Update `README.md` Features and `.github/copilot-instructions.md` (Architecture, State management)
- [x] 4.5 Run `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run test:e2e`
