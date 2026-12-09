## 1. Schedule and clock

- [x] 1.1 Replace `SCHEDULE` display strings with ISO night starts and a `TIME_ZONE` constant in `src/data/schedule.ts`; format dates and times from them (keep existing consumers working)
- [x] 1.2 Add an injectable clock module and wire the demo replay's virtual time into it
- [x] 1.3 Implement `currentPhase(now)` (before, live, between, after; night ends on finished or start + 3 h) with unit tests in `tests/unit`
- [x] 1.4 Add shared constants (assumed 12.5 mph, 30 min window, 10/20 skew, 5 min rounding, content version) in one module

## 2. ETA and street runs

- [x] 2.1 Implement `streetRuns(segments)` with name merging and the 100 m short-run fold; test against both nights' real segments
- [x] 2.2 Implement `arrivalWindow` (along-route distance, pace blend, skew, rounding, clamp to start, narrowing only on measured data, suppression on signal-lost or detour) with unit tests
- [x] 2.3 Implement estimate wording (clock window, minutes away, due any time now, passed N minutes ago) with Pacific-time formatting and tests

## 3. Estimated position and go-live flag

- [x] 3.1 Implement `EstimatedSource` as a `PositionSource` emitting fixes from the clock, clamped to route length, tagged `estimated`
- [x] 3.2 Implement the `GoLiveSource` interface and the `live.json` poller (jitter, slower when hidden, `no-store`, fail-closed, keep state on transient failure) with tests
- [ ] 3.3 Add `live.json` (`{ "live": false }`) to `public/` and document cache headers and the upload step (moved to #51)
- [x] 3.4 Support `startedAt` and `paceMph` corrections and verify glide versus jump on change (500 m)
- [x] 3.5 (optional) Support `paused` and `positionM` in the flag
- [x] 3.6 Update `state.ts` and `tracker.ts` so live mode starts from `?demo=live` or the flag, picks the demo or estimated source, and exposes `positionKind`; add store tests
- [x] 3.7 Show the "Estimated position" label and the "Demo replay" label; keep the LIVE chip only for non-estimated live

## 4. UI

- [x] 4.1 Build the upcoming-streets list component (windowed rows, show full route, statuses with icons and text, before and after states, signal messages) with a component test
- [x] 4.2 Add the header countdown and clock with the tiered tick rate and the between and starting-now states
- [x] 4.3 Handle viewed versus active night in the list (scheduled start for a non-active night)
- [ ] 4.4 Keep the route chainage in `NightMatch`, pin the searched address as a list row, and update the popup text, fallback line and explainer control in `addressResult.ts` and `popupTheme.ts` (moved to #49)
- [x] 4.5 Remove the FindMyStreet chip picker and its stale placeholder stops; update `StatusCard` and affected unit and e2e tests
- [ ] 4.6 Check the list in the phone InfoSheet peek height and on wide screens (moved to #48)

## 5. Explainer dialog

- [ ] 5.1 Write phase-aware copy as a pure function of phase and position kind, using the shared constants, including the how-to steps (moved to #50)
- [ ] 5.2 Add the single `calcite-dialog` at app level with `explainerOpen` in `state.ts`, focus return, Escape and Got it (moved to #50)
- [ ] 5.3 Implement first-visit-per-phase-and-version auto-open with `localStorage`, suppression via `?nodialog` or a seeded key, and no auto-open after the event (moved to #50)
- [ ] 5.4 Add the "How is this estimated?" control to the popup, list and header, and the popup-to-store event (moved to #50)
- [ ] 5.5 Unit tests for copy, phase variants and the auto-open rule; e2e test for open, dismiss and reopen (moved to #50)

## 6. Verification and docs

- [ ] 6.1 Run `npm run lint`, `npm run typecheck`, `npm run test:run` and `npm run test:e2e`; format changed files with Oxfmt (moved to #52)
- [ ] 6.2 Verify visually (dev server, `?demo=live`, a local `live.json` flip, phone and desktop widths) and check console and network (moved to #52)
- [ ] 6.3 Update `README.md` (features, go-live steps) and `.github/copilot-instructions.md` (architecture, state, schedule, go-live flag, conventions) per the documentation checklist (moved to #51)
- [ ] 6.4 Deploy to dev for stakeholder review; confirm prod serves `live: false` (moved to #52)
