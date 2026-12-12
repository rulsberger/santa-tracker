## Why

Live mode today runs on a synthetic demo replay or a clock estimate. The real position will come from ArcGIS Field Maps location sharing on a phone in the lead police car (about 12 mph). The hosted "Last Known Locations" layer is publicly queryable, uploads within about 1 s of the device fix, and carries `location_timestamp`, `speed` and `course`. On an unmanaged phone Field Maps uploads a fix only about every 60 s (about 1,050 ft at 12 mph), so the app must show a believable position between fixes. The event is two nights of about three hours, so the feed only needs to work then.

## What Changes

- Add a `FieldMapsSource` (a `PositionSource` built on the existing `PollingSource`) that queries the newest point of a configured feature layer every 3 s, directly from the browser (no proxy or Netlify function) and converts it to a `Fix`.
- Make the layer URL and field names configuration (`VITE_TRACK_LAYER_URL`, optional field overrides), so the same source can read a QuickCapture point layer later.
- Carry the device `speed` on fixes and into the tracker snapshot; extend `Glide` so the drawn sleigh keeps advancing along the route at the last known speed between fixes (capped), never moves backward, and eases onto the next fix.
- Allow a longer signal-lost threshold for the measured source, and show how old the last fix is when it is stale.
- When the go-live flag turns live mode on and a layer URL is configured, track by measured fixes (`positionKind: 'measured'`); otherwise keep the clock estimate. The demo replay is unchanged.
- Add a debug option so the first fix may be anywhere on the route, for a test drive of a few streets.

## Capabilities

### New Capabilities

- `field-maps-position-source`: reading the newest device position from a hosted feature layer, polling rules, mapping to fixes, extrapolation between fixes, and staleness.

### Modified Capabilities

- `live-mode`: the requirement that live mode uses only synthetic data changes: with a configured layer, live mode driven by the go-live flag uses real fixes.

## Impact

- New: `src/source/featureLayer.ts` (adapter and `FieldMapsSource`), tests in `tests/unit/source/`.
- Changed: `src/eta/tracker.ts` (`Fix.speed`, snapshot speed, optional start zone), `src/stores/glide.ts` (extrapolation), `src/components/App/index.tsx` (source selection), `StatusCard` (last-seen age), `src/vite-env.d.ts` and env docs, `docs/debug.md`, `README.md`, `.github/copilot-instructions.md`.
- External: the public Field Maps tracking view (`...Track_View/FeatureServer/1`); no token. Needs CORS to work from the browser, to be confirmed. Field Maps itself stays at its fixed 60 s upload on unmanaged phones; a QuickCapture project (5 s) is an optional later source swap by configuration.
