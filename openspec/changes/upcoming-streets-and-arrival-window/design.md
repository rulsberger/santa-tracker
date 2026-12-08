## Context

See proposal.md for motivation. Current state:

- Route data: `src/data/routes/<night>.ts` holds the polyline plus `RouteSegment[]` (`street`, `startM`, `endM`, roughly 50 to 100 m each). `Stop` objects in `src/demo/demo.ts` are placeholders at fractions of route length.
- Engine: `RouteTracker` (`src/eta`) turns fixes into `mHigh` and a rolling `pace`; `etaRange`/`formatEta` give a minutes range. `PollingSource` (`src/source`) is a generic poller; only the mock source is wired.
- Glide: `stores/glide.ts` smooths chainage between updates and treats jumps over 500 m as teleports.
- Address lookup: `classifyAddress` calls `route.nearest()`, which returns the chainage `m`, but `NightMatch` drops it.
- Live mode: `state.liveMode` is set once from `?demo=live`. `SCHEDULE` holds display strings only.
- Deploy: `labsdev.esri.com` (push, dev environment) and `labs.esri.com` (tag or manual, prod environment), both S3-backed via AWS workflows.
- Position feed: a hosted feature service is being built separately and is out of scope here.

## Goals / Non-Goals

**Goals:**
- One pure ETA/window module and one clock shared by the list, the popup, the countdown and the dialog.
- A truthful experience with no real feed: estimated position along the route, labelled as such.
- The go-live switch on the day without a deploy, while the public build stays quiet.
- Everything derived from existing data (segments, `m` from address lookup, tracker snapshot).

**Non-Goals:**
- The feature-service adapter and retiring `live.json` (separate change).
- Side-of-street or neighborhood-half data for list rows.
- Runtime overrides of the schedule dates; dates stay in code.
- Per-segment learned pace.

## Decisions

**1. Pure modules under `src/eta`, UI reads them through the stores.**
`streetRuns(segments)`, `arrivalWindow(...)` and `currentPhase(now, schedule)` are pure and unit tested. Components get values from MobX computeds. Alternative: compute inside components, rejected because the popup (SDK-rendered HTML) and the React list must give identical numbers.

**2. Street runs merge by name, then fold short runs.**
Merging by street name keeps combined labels such as "Baylor Street / Berkeley Avenue" as their own run. Runs under 100 m fold into the previous run (the next one for the first). Alternative: hide short runs; rejected because hiding would leave gaps in the distance accounting.

**3. Window skew 10 early / 20 late, 5-minute rounding, clamped to start.**
Residents prefer being early; parades tend to run behind. Fixed width while position is estimated; narrows to 20 and 10 minutes only with measured fixes because narrowing implies information that a clock estimate lacks. Alternative: centered window; rejected for the asymmetry of costs. Constants live in one place and feed the dialog copy.

**4. Pace blend.**
`pace = w * measured + (1 - w) * assumed`, with `w` growing with distance covered (0 at the start, 1 after about 1.5 km of measured travel). This avoids a jumpy list from the first few fixes and from dwell stops. The estimate anchors to `lastFixT` and the snapped `mHigh`, not to `now`, so a lagging feed does not shift numbers.

**5. Schedule as ISO instants plus a phase function.**
Replace the display strings and shared `startTime` with an ISO start per night and a `TIME_ZONE` constant; format with `Intl.DateTimeFormat` using the zone. `currentPhase(now)` returns `{ night, phase }`. A night ends on tracker `finished` or start + 3 h. Alternative: keep strings and parse; rejected as fragile.

**6. Clock is injected.**
A `clock` module exposes `now()`; the demo replay installs a virtual clock. The countdown ticks once per second only in the final 10 minutes, once per 30 s within a day, and once per minute otherwise.

**7. Viewed night and active night are separate state.**
The NightSwitcher keeps choosing the viewed night; the active night comes from the phase. Countdown and live data follow the active night. When the two differ the list shows scheduled starts. Alternative: switcher defaults to and locks to the active night; rejected as it removes a feature people use in schedule mode.

**8. `EstimatedSource` implements `PositionSource`.**
It emits synthesized fixes (`m = pace * (now - startedAt)`, clamped to route length) through the same handlers as other sources, so `TrackerStore`, glide, markers, list and popup need no special cases. It is tagged `kind: 'estimated'` so the UI shows "Estimated position" and the window does not narrow. Re-anchoring after a flag edit reuses glide: under 500 m glides, over 500 m jumps. Alternative: hide the sleigh until a real feed exists; rejected because stakeholders and residents get no sense of motion.

**9. Go-live flag is a polled static file behind a small interface.**
`GoLiveSource.read(): Promise<LiveFlag | undefined>` with a `live.json` implementation, polled about every 60 s with jitter, slower when hidden, `cache: 'no-store'`, fail-closed (undefined means off; transient failure while live keeps state). The feature-service change replaces the implementation. Alternatives: build-time flag (needs a deploy on the day), time-based auto switch (removes organizer control), deriving it from the feed (not built yet, and polling it early exposes it).

**10. Preview vs. production.**
`?demo=live` stays as the stakeholder preview on any environment, labelled "Demo replay". The dev environment is the stakeholder review target; prod stays pre-live until the flag file is set. A missing `live.json` file on prod means off.

**11. Address pin shares one model with the list.**
`NightMatch` keeps the route chainage `m`. A searched address stores `pinned = { nightId, m, street }` in `state`, and the list renders it as a pinned row using the same `arrivalWindow`. The popup text is built from the same function. FindMyStreet's chip picker is removed as superseded; the map-tap selection path is replaced by the address pin.

**12. Explainer dialog is one `calcite-dialog` at app level.**
Mounted once in `App` (not in the InfoSheet or popup, to avoid clipping), opened by an observable `explainerOpen` in `state.ts`. The popup control dispatches an event to the store since SDK popup HTML cannot call React directly, as with `addressPopupOpen`. First-visit key: `explainer:<phase>:<version>` in `localStorage`; suppressed by a `?nodialog` parameter or the same key pre-seeded in tests. Copy is a pure function of `(phase, positionKind)` using the shared constants.

## Risks / Trade-offs

- [Clock estimate drifts from the real sleigh] → Always labelled "Estimated position"; window stays 30 minutes; `startedAt`, `paceMph`, `paused` and `positionM` corrections in `live.json`.
- [Edge-cached `live.json` delays the switch] → `no-store` on the request plus a short or no-cache header on the object; document the upload command.
- [Dwell stops make measured pace swing] → Blend with the assumed pace and a longer smoothing window once real fixes exist (revisit in the feature-service change).
- [Dialog fatigue or blocking] → Once per phase and version, dismissible, suppressible, never after the event.
- [Preview link forwarded to the public] → "Demo replay" label; nothing sensitive is behind it.
- [Street names split or combine oddly] → Merge by exact name; check the digitizer output for both nights while writing run tests.
- [Segment names do not match what residents call streets] → The list reads segment names as digitized; fix in the route data, not the UI.
- [Removing FindMyStreet drops a path used by tests and e2e] → Update `tests/unit/components` and the e2e spec in the same task as the removal.

## Migration Plan

1. Land schedule, ETA and run modules with tests, then the list, popup and dialog (stakeholder-review build, deployed to dev).
2. Land the estimated source and `live.json` poller; verify with `?demo=live` and a local `live.json`.
3. Deploy to prod with `live.json` set to `{ "live": false }`.
4. On the day, upload `live.json` with `live: true` (and `startedAt`) to the prod bucket; roll back by setting `live: false`.
5. The feature-service change later replaces `EstimatedSource` and the flag implementation.

## Open Questions

- Whether the `live.json` upload goes through a manual workflow or the AWS console.
- Exact first-visit copy and whether to include a safety or etiquette line.
- Whether `positionM` and `paused` ship in this change or follow it (the specs allow them; tasks mark them optional).
