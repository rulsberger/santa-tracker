## Context

- `PositionSource` (`src/source/types.ts`) feeds `Fix { t, lon, lat, acc }` to `RouteTracker`, which snaps to the route and exposes `snapshot` through `TrackerStore`. `PollingSource` already implements history-then-deltas polling with jitter, hidden-tab slowdown and backoff; nothing uses it yet.
- Today live mode starts from `live.json` (`LiveJsonSource` -> `state.applyGoLiveFlag`) and `App` runs an `EstimatedSource` (`positionKind: 'estimated'`). `'measured'` exists as a kind but has no source.
- `Glide` (`src/stores/glide.ts`) eases the drawn chainage toward each new snapped chainage over the previous gap, capped at 20 s, so with 60 s fixes the sleigh would glide for 20 s and then stand still for 40 s.
- Measured on 2026-12-12 against the Field Maps tracking view (`.../Track_View/FeatureServer/1`, "Last Known Locations"): anonymous, WGS84, one row, `location_timestamp` (device time) and `last_edited_date` differ by about 0.6-1.2 s, a new fix about every 61-64 s (Field Maps on an unmanaged phone), `speed` in m/s, `course` in degrees, `horizontal_accuracy` about 2 m.
- The tracker requires the first fix within 150 m of the route start, and treats 90 s of silence as signal lost; both are too strict for 60 s fixes and a mid-route test drive.

## Goals / Non-Goals

**Goals:**
- Show Santa's real position from the layer with the existing tracker, ETAs and views unchanged.
- Look right at 12 mph with fixes every 60 s, and better still if the cadence later drops to 5 s.
- Be testable tonight on a real drive of a couple of streets.

**Non-Goals:**
- A proxy or Netlify function (the layer is public; ArcGIS capacity is handled on the Esri side).
- Changing the Field Maps upload interval (fixed at 60 s without MDM) or building a QuickCapture project.
- Authenticated or multi-vehicle tracking.
- Falling back from measured to estimated mid-event (the status shows signal lost instead).

## Decisions

1. **Adapter on `PollingSource`.** `src/source/featureLayer.ts` exports a `fetchNewest` adapter and `createFieldMapsSource(config)`. It queries `where=1=1&outFields=...&orderByFields=<time> DESC&resultRecordCount=1&outSR=4326&f=json`. History = the same newest-point query (the LKL layer holds one row); the cursor is the last timestamp, and older or equal timestamps are dropped. A QuickCapture point layer works unchanged because it also returns its newest point.
   - Alternative rejected: a Netlify function with an edge cache. It adds a moving part for no latency gain; if load worries us we can set `VITE_TRACK_LAYER_URL` to a proxy later.
2. **Configuration by env, not `AppConfig`.** `VITE_TRACK_LAYER_URL` (layer endpoint, no query), optional `VITE_TRACK_FIELD_TIME|SPEED|COURSE|ACCURACY` (defaults match Field Maps), `VITE_TRACK_STALE_S` (default 150), `VITE_TRACK_POLL_MS` (default 3000). The URL is public data, so it is safe in the bundle. Unset URL means estimated.
3. **Source selection in `App`.** When not demo and live, a configured URL makes `state.setPositionKind('measured')` and starts the measured source with the tracker; otherwise today's `EstimatedSource`. The `live.json` flag still decides when live starts, so before the event nothing is queried.
4. **Speed on fixes.** Add `speed?: number` (m/s) to `Fix` and `speedMps?` to `TrackerSnapshot` (speed of the newest accepted fix; unset when unknown, which falls back to the tracker pace). Snapshot also exposes `lastFixT` (already there) so the glide knows the age.
5. **Extrapolating glide.** `Glide.push` also receives the fix time and speed. The target chainage becomes `m + min(speed, vMax) * min(now - lastFixT, 70 s)`, clamped to the route length; zero speed gives no advance. Drawn position is monotonic: when a new fix lands behind the drawn position (within the jump distance), hold at the drawn value and let the target catch up instead of easing backward; a confirmed reversal (the tracker moves `m` back) is allowed through. Eased-onto-target time stays at least 1 s. Demo and estimated sources pass no speed, so their behavior is unchanged (the glide keeps today's gap-based easing when speed is undefined).
   - Alternative rejected: using the tracker's rolling pace, which includes dwell time, so a moving car would be under-predicted after a stop. The device speed is exact.
6. **Stale handling.** `TrackerOptions.staleAfterMs` is passed per source (150 s measured; the 90 s default stays for the others). `StatusCard` adds "last seen Ns ago" when the state is `signal-lost`, from `lastFixT` and the clock.
7. **Test drive.** `?startzone=any` (debug, documented in `docs/debug.md`) constructs the tracker with an unbounded `startZone`, so the first fix may be anywhere on the route. For the drive, the go-live flag is set locally by editing `public/live.json` (`{ "live": true }`, `startedAt` unused for measured) and the dev server runs with `VITE_TRACK_LAYER_URL`.
8. **Units and fields.** `speed` and `horizontal_accuracy` are used as m/s and metres; a null speed means unknown. Points with null geometry are skipped.

## Risks / Trade-offs

- **CORS**: verified only with curl so far. Task 1 checks it from the browser; if blocked, the fallback is the Netlify function from the earlier plan.
- **Load**: 100+ viewers polling every 3 s hits `utility.arcgis.com` directly. The Esri side can scale for the nights; the fallback is a cached proxy. Hidden tabs poll slowly.
- **Overshoot at a turn** with 60 s gaps: cap at 70 s, monotonic hold, and the tracker snap keeps the sleigh on the street.
- **Slow cadence on unmanaged phones**: the extrapolation is the mitigation; QuickCapture (5 s) is a config swap.
- **Mid-route test start** relaxes the tracker's first-fix guard; it is a debug option only.
- **Layer URL in the bundle**: it is a public view; if it must be private later, route through a function that holds a token.
