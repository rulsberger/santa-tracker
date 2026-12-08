## Why

Residents want to know "when should I be outside?", not just which night Santa visits. Today the app shows a single "next stop" line and placeholder stops, and the address popup gives only a date and "after 5:30 pm". There is no real position feed yet (a feature service is being built separately), the live view must stay hidden from the public until the day of the event, and stakeholders need a deployed build to review now.

## What Changes

- Add an **upcoming streets list** built from the digitized route segments (consecutive segments merged into street runs): the current street, the next few, and a "Show full route" expansion, with per-street arrival estimates.
- Add a **30-minute arrival window** (skewed early, rounded to 5 minutes) for any street or searched address, shown in the address popup and as a pinned row in the list. A searched address resolves to a route chainage (`m`) and uses the same ETA logic as the list.
- Add a **schedule model** with ISO start times per night in America/Los_Angeles and a `currentNight(now)` phase (`before`, `live`, `between`, `after`), plus a **countdown** before the start and a current-time clock afterwards.
- Add an **explainer dialog** ("How is this estimated?" plus a how-to) that opens on first visit per phase and version, with copy that changes by phase and is reachable from the popup, the list and the header.
- Add an **estimated position source** that places the sleigh along the route from the clock (assumed 12.5 mph) when no real feed exists, labelled "Estimated position".
- Add a **go-live flag** (`live.json`, polled, fail-closed) that starts the estimated run and can be corrected by hand (`startedAt`, `paceMph`). `?demo=live` remains the stakeholder preview and gets a "Demo replay" label.
- **BREAKING (spec level):** live mode is no longer synthetic-data-only and is no longer enabled solely by `?demo=live`; the app makes one small request for `live.json`. The address popup now shows an arrival window instead of only "after 5:30 pm".
- Out of scope: the feature-service position adapter and its go-live (a separate follow-up change), per-segment side-of-street data, runtime date overrides.

## Capabilities

### New Capabilities

- `upcoming-streets`: street-run derivation from route segments and the windowed upcoming-streets list with statuses and estimates.
- `arrival-window`: ETA model (assumed pace, blend with measured pace, 30-minute window, skew, rounding, clamping, narrowing for measured data) shared by the list and the address popup.
- `tour-schedule`: ISO per-night start times, timezone, night phases, countdown and clock.
- `explainer-dialog`: phase-aware "how is this estimated" dialog, how-to steps, first-visit auto-open, dismissal and test suppression.
- `estimated-position`: clock-driven position source along the route, with labelling and manual corrections.
- `go-live-flag`: the polled `live.json` flag, its fields, fail-closed behavior and caching requirements.

### Modified Capabilities

- `live-mode`: live mode may start from the go-live flag as well as `?demo=live`; the estimated source is a permitted source; one request for `live.json` is allowed; "Demo replay" label for `?demo=live`; schedule mode may show arrival windows.
- `address-lookup`: matches keep the route chainage, and the popup shows the arrival window and the explainer link instead of only "after 5:30 pm".

## Impact

- Code: `src/data/schedule.ts`, new `src/eta` modules (street runs, arrival window), `src/source` (estimated source, live flag poller), `src/stores/{state,tracker}.ts`, `src/utils/addressLookup.ts`, `src/components/TrackerMap/addressResult.ts`, `popupTheme.ts`, `InfoSheet`, `StatusCard`, `FindMyStreet` (superseded by the list and address pin), `AppHeader`, a new dialog and list component.
- Deploy: `live.json` is a small static file next to the app, with a short or `no-store` cache header. Dev (`labsdev.esri.com`) is the stakeholder review target; prod stays pre-live.
- Docs: `README.md` and `.github/copilot-instructions.md` (architecture, state, schedule, go-live) per the documentation checklist.
- Dependencies: none new (Calcite `calcite-dialog` is already in the Calcite package).
