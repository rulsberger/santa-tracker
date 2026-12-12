## 1. Verify the feed from the browser

- [ ] 1.1 From the dev server, `fetch` the layer query URL and confirm CORS and the response shape (note it in the PR)
- [ ] 1.2 Add `VITE_TRACK_*` typings to `src/vite-env.d.ts` and document them (README, copilot-instructions)

## 2. Feature layer source

- [ ] 2.1 Add `src/source/featureLayer.ts`: config reader (URL, field names, poll interval, stale), `fetchNewest` adapter (newest by time, null geometry skipped, same/older timestamp dropped), and a `PollingSource`-based factory (3 s, small jitter)
- [ ] 2.2 Unit tests in `tests/unit/source/featureLayer.test.ts` (mapped fix, duplicate timestamp, null speed, failure keeps state, configured field names)

## 3. Tracker and glide

- [ ] 3.1 Add `Fix.speed`, `TrackerSnapshot.speedMps`, and per-source `staleAfterMs` / `startZone` options to `src/eta/tracker.ts`; tests in `tests/unit/eta/`
- [ ] 3.2 Extend `Glide` in `src/stores/glide.ts`: extrapolate by speed up to 70 s, cap at the route end, zero speed holds, monotonic hold when a fix lands behind; unchanged behavior when no speed (demo, estimated); tests in `tests/unit/stores/`
- [ ] 3.3 Feed fix time and speed from the snapshot into the glide

## 4. App wiring and UI

- [ ] 4.1 In `App`, start the measured source when live and a layer URL is set (`positionKind: 'measured'`), keep the estimated source otherwise, and never poll while not live
- [ ] 4.2 `StatusCard`: show "last seen N s ago" when signal is lost; update its tests
- [ ] 4.3 Add the `?startzone=any` debug option and document it in `docs/debug.md`

## 5. Docs and test drive

- [ ] 5.1 Update `README.md` and `.github/copilot-instructions.md` (architecture: measured source, glide extrapolation, env vars)
- [ ] 5.2 Run lint, typecheck, unit and e2e tests
- [ ] 5.3 Test drive: dev server with `VITE_TRACK_LAYER_URL`, `public/live.json` set live (do not commit), `?startzone=any`; drive a couple of streets and check marker motion, current street, stale status; record findings
- [ ] 5.4 Revert `public/live.json`, commit and open the PR
