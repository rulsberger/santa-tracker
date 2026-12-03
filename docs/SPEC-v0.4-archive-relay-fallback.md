# Santa Tracker — Engineering Spec (v0.4, for review)

Changes in v0.4: **no display delay** (optional, default off); the map shows Santa snapped to the route with a traveled vs upcoming route split ("has Santa passed my house?"); cold-start replays the night's points to rebuild progress.

Changes in v0.3: **ingest decided: Field Maps Tracker** with a temporary dedicated named user (Field license); no relay/PWA in v1; Location Platform account used only for the public basemap + geocoding key; delay implemented by a filtered public view (to be proven by a spike, §3.0), with a tiny scheduled copier as fallback. §3.1–3.4 and §4.2 are kept as the fallback design.

Changes in v0.2: ETA targets any address/point (no formal stops); geocoder search via public API key (C3 relaxed); second Field license accepted for Tracker option; no public editing and no sightings feature.

Status: **DRAFT — awaiting review. No application code has been written.**
Base: seeded from `geoxc-arcgis-template` (React 19 + Vite + MobX + Calcite + ArcGIS Maps SDK for JavaScript + OpenSpec workflow).
Reference event: Fircrest PD "Santa Sleigh Ride" — two nights (North End / South End), ~5:30 PM, Pacific time, one escorted vehicle through residential neighborhoods.

## 0. How to read this

- §1–2 goals and assumptions. §3 architecture. §4 schemas and sharing. §5 ETA algorithm. §6 frontend. §7 testing. §8 failure modes. §9 security. §10 open questions. §11 plan.
- Decisions the owner deferred are marked **[DEFERRED]**. The design keeps them swappable behind a stable contract (§3.2).
- Once approved, this document is decomposed into OpenSpec artifacts under `openspec/changes/santa-tracker-v1/` (proposal → specs → design → tasks) and implemented with the template's `openspec-apply-change` workflow.

## 1. Goals, constraints, non-goals

Goals: anonymous, mobile-first, near-real-time sleigh map with a per-street ETA *range*; safe to publish; reusable as an ArcGIS demo of "community real-time tracking, one vehicle".

Hard constraints (from the brief, restated as testable rules):

| # | Rule | How it is enforced |
|---|------|--------------------|
| C1 | Viewers anonymous; one ArcGIS Online licensed user | Public layers/views; no sign-in code in the shipped app (template auth stripped) |
| C2 | No Velocity / GeoEvent / stream services | Polling a feature layer |
| C3 | No live routing/network analysis from browser; **geocoding relaxed (v0.2)** | Route solved once offline; ETA to an address is computed along the pre-solved route in the browser (no routing service). Only *temporary* (`forStorage=false`) address search/suggest/reverse is allowed from the browser, via a referrer-locked API key scoped to Geocoding + Basemaps only (§9.3) |
| C4 | Safe to publish | Public view is query-only; event window via an optional `event` table + unshare kill switch; **display delay is optional and defaults to 0 (v0.4)** (§3.0, §9) |
| C5 | Mobile-first, cell data | Tiny payloads, static layers cached, polling backoff, no heavy widgets |

Non-goals: user accounts, push notifications, historical playback, native apps.

## 2. Assumptions (change any of these and I'll revise)

1. **ArcGIS product:** ArcGIS Online (arcgis.com), one Creator-level user (owner). Not Enterprise.
2. **Scale:** a few hundred to low thousands of concurrent viewers; one vehicle; ~2–3 h per night; two nights/routes (`route_id` = `north`, `south`). Event data model supports N routes.
3. **Time zone** `America/Los_Angeles`; all stored timestamps are UTC epoch ms (ArcGIS `esriFieldTypeDate`).
4. **(v0.2) There are no formal stops.** Anyone can watch from their driveway. The primary query is "ETA to *my address*" via geocoder search, "use my location", or map tap. The `stops` layer is demoted to optional **landmarks** (neighborhood names/progress markers, §4.4). The town's address points are not available, so search uses the Esri geocoder (§6, §9.3), not a local index.
5. **(v0.4) No display delay by default.** The route is public and the event is escorted and community-run; real-time is the product ("has Santa passed my house?"). A delay remains an optional config (§3.0) if you change your mind.
6. **Basemap for anonymous users** uses an ArcGIS basemap via a referrer-restricted, basemap-scoped API key (see §9.3, open question Q2). It is not a "premium analysis" service but is metered.
7. **Public repo** (`github.com/rulsberger/santa-tracker`). No secrets, no real route coordinates of private data; the route is already public (published map images).
8. **Both routes are pre-published** by the city, so route/stops geometry is not sensitive. Live position is the sensitive item.
9. Phone in the vehicle is owned by the volunteer/driver, plugged into vehicle power.
10. Hosting for the frontend (static) and relay is **[DEFERRED]**; spec assumes only "HTTPS static host" + "a small container/ASGI host".

## 3. Architecture

```
 Driver phone ──fix──▶ Relay (FastAPI) ──applyEdits──▶ sleigh_track (private)
   (PWA or Tracker)        │  validate, rate-limit,
                           │  event-window gate,
                           └─ delayed publisher ───▶ sleigh_latest (public)
                                                     route, stops, event (public, static-ish)
 Viewer phone (anonymous React app) ── GET query ───▶ public layers only
        └─ ETA engine runs in the browser (pure TS module, shared with simulator/tests)
```

### 3.0 Decision (v0.3): Field Maps Tracker, serverless

```
 Driver phone (Field Maps, Tracker, signed in as temp Field user)
        └─ writes ─▶ track layer (private, Location Tracking enabled; Field-schema fields)
                          └─ public VIEW with rolling filter (delay + recent-only), query-only
 Viewer phone (anonymous React app) ── query newest point ──▶ public view
                                      ── route / event (static public layers)
                                      ── basemap + geocoder (Location Platform API key)
```

- **Driver:** installs the free Field Maps app, signs in as a dedicated named user created for the event (deleted afterwards). The user owns no content; the track layer and map are owned by you and shared to the driver via a group; custom role limited to Field Maps/edit-only.
- **Real time, no delay (v0.4):** the public view is a plain query-only view of the track layer with a **static** filter (e.g., only points on/after the event start, so rehearsal points are hidden). Optional delay: add `location_timestamp <= CURRENT_TIMESTAMP - INTERVAL 'N' SECOND` to the view filter (or `delay_s` in the client) — off by default.
- **What viewers see:** Santa snapped to the route; the route split at Santa's progress into **traveled** (solid, muted) and **upcoming** (dashed/bright) so anyone can see whether Santa already passed their house. The raw GPS trail is not drawn; only the route is.
- **Cold start:** a viewer opening the app mid-event downloads the night's points once (roughly 2–3k points, minimal fields, paged, ~100 KB compressed) and **replays them through the ETA module** to rebuild exact progress and pace (needed because the route overlaps itself, so one point alone can't tell which pass Santa is on). After that, poll for rows newer than the last seen (`OBJECTID`/timestamp).
- **Event window/kill switch:** no server gate. The window is "driver is tracking"; the client also respects the public `event` table (start/end/message/mode); emergency stop = driver stops tracking, or you unshare the view.
- **Trade-offs:** the whole night's trail is queryable via the public URL (the traveled route is shown anyway); track schema is Field Maps' fixed schema (adapt `speed`, `course`, `horizontal_accuracy`, timestamp field names in §4.1); no custom `seq`, so the client dedupes by OBJECTID/timestamp.
- **Spike required before coding (go/no-go):** (1) the track layer's view can be shared publicly while the source stays private, and anonymous query works; (2) a static view filter hides rehearsal data; (3) cache-control gives ≤ ~10 s freshness at expected viewer load; (4) a Field-licensed named user with the minimal role can run Tracker end to end; (5) end-to-end latency/battery on a real drive; (6) paged cold-start download size/time on a throttled phone. If (1) fails, use the **fallback**: a scheduled copier (Azure Function or ArcGIS Notebook task) copies points into a separate public layer (§4.2).
- **Location Platform:** one account holds the public API key (Basemaps + Geocoding only), billed/capped separately from the AGOL org (§9.3). It does not host the tracking data or run Tracker.
- Because of this, **§3.1–3.4 (PWA, relay, ingest contract) are not in scope for v1**, and the relay/FastAPI scaffold is dropped from §11. They stay documented as the fallback.

### 3.1 Location ingest — options and recommendation (superseded by §3.0)

| | (a) Field Maps + Tracker | (b) PWA → relay → applyEdits |
|---|---|---|
| Background reliability | Excellent (native, OS-managed location) | Poor-to-fair: browser must stay foreground with screen on |
| Battery | Efficient | Heavier (screen on + high-accuracy GPS); needs car power |
| Credentials on phone | **Yes** — an ArcGIS sign-in session on the driver's phone (it would be *your* only licensed account, or a 2nd paid license) | **None** — phone holds only a revocable relay device token |
| Licensing | Needs Field Maps mobile-worker/Creator license for each tracking user → conflicts with "one licensed user" | None |
| Delay / event window | Not possible in the tracker write path; still needs a server-side poller that copies `sleigh_track`→delayed `sleigh_latest` | Built into relay |
| Custom fields (accuracy, heading, seq) | Fixed track schema (Tracks layer) | Fully custom |
| Offline buffering | Built in | Must build (queue + batch, §3.3) |
| Moving parts | Fewer on the phone, **still need a worker** for delay | One relay |

**v0.2 note:** a second Field Maps license for the driver is now an acceptable path for (a): a dedicated user whose role can only add to `sleigh_track` limits the risk of a signed-in phone. Tracker still cannot apply the display delay, so a server-side delayed publisher (polling `sleigh_track`) is required either way. Field Maps requires an ArcGIS Online user; ArcGIS Location Platform accounts do not provide a data-collection app, so Location Platform would only matter for keys/geocoding. Public (anonymous) editing of any position layer is rejected: anyone could inject fake locations. Decision stays open.

Provisional lean: **(b)**, because it keeps tokens off the phone, fits the single-license constraint, and the relay is required anyway to implement the delay/gate. **Tracker is a strong backup**: its record can feed the same publisher. Not locked in; decision deferred per your note.

Design consequence: everything downstream depends only on the **Ingest Contract** below, so either option plugs in.

### 3.2 Ingest contract (stable)

`POST /v1/fixes` (HTTPS, `Authorization: Bearer <device-token>`)

```json
{ "route_id": "north",
  "fixes": [ { "t": 1765590600123, "lat": 47.2431, "lon": -122.5156,
               "acc": 8.5, "spd": 4.2, "hdg": 91.0, "seq": 1042 } ] }
```

- Batched (1–60 fixes) so dropouts can be flushed in order.
- Relay validates: lat/lon bounds, `acc` ≤ 100 m (else stored-but-flagged `quality='poor'`), timestamp within ±5 min of server time, monotonically increasing `seq`, rate limit (≤ 1 request/2 s, ≤ 20 fixes/request).
- Responds `{ "accepted": n, "latest_seq": s, "server_time": ms, "state": "live|outside_window|paused" }`. The phone app uses `state` to show "recording / not in event window".
- `GET /v1/health` and `POST /v1/admin/pause|resume` (admin token) for the kill switch.

### 3.3 PWA details for option (b)

- Installable PWA, HTTPS only, single screen: big Start/Stop, status, queue depth, last-fix age, battery %.
- `navigator.geolocation.watchPosition` with `enableHighAccuracy:true, maximumAge:0, timeout:15000`. Adaptive send cadence: 5 s moving; 15 s when speed < 0.5 m/s for > 30 s (the truck is parked at a stop).
- **Screen Wake Lock** (`navigator.wakeLock.request('screen')`): requires secure context and a user gesture (the Start button). The lock is released when the page is hidden, so re-acquire on `visibilitychange`. Support caveat: iOS Safari ≥ 16.4; home-screen web apps had wake-lock bugs on some iOS versions → **verify on the actual phone**, fall back to a hidden looping muted video (NoSleep technique) if needed.
- Foreground-only: web pages cannot track in the background. Mitigations: phone in a dash mount, app in foreground, screen at minimum brightness via a mostly-black UI (OLED), **plugged into vehicle power**, Low Power Mode off, "Do Not Disturb" on, cellular not Wi-Fi-assist-only, battery-level warning at 30 %.
- Offline queue in IndexedDB; flush in order on reconnect (batch ≤ 20). The relay dedupes by `seq`.
- Device token: random 256-bit, stored hashed in the relay; one per phone; revoked by editing relay config. Pairing: admin shows a QR code containing a one-time pairing code → phone exchanges it for the token.
- Pre-event checklist item: a 20-minute drive test on the real phone and real carrier.

### 3.4 Relay (FastAPI) responsibilities

1. Authenticate device; enforce event window/pause state (reads the `event` table, cached 15 s).
2. Append raw fixes to `sleigh_track` via `applyEdits` (adds), **batched** per request.
3. Maintain `sleigh_latest`: one feature per `route_id`, updated via `applyEdits` (`updates`) with the fix that is `delay_s` old (**delayed publisher**: a background task runs every ~5 s; takes the newest buffered fix with `t ≤ now − delay_s`; interpolates between buffered fixes; writes only if changed).
4. Never write to public layers outside the event window; at window end write `status='finished'`; before start, `status='not_started'` and **null geometry**.
5. ArcGIS credential lives only in relay env vars (§9.2). Token refresh handled server-side.
6. Pluggable `Store` adapter: `ArcGISStore` and `FileStore` (JSON on disk, used by the simulator and local dev — no ArcGIS needed).
7. Tiny memory buffer of the last ~15 minutes of fixes (also lets the relay restart without a gap: it re-reads recent rows from `sleigh_track`).

Credit/cost: edits and feature queries against hosted layers do not consume credits; only storage does (negligible: ~2–3 k points/night). Public read traffic is served by the layer, so §4.4 sets cache control.

## 4. Data model

All layers are hosted feature layers in ArcGIS Online, **WGS84 (4326)** storage, owned by you. (Display is Web Mercator in the SDK; ETA math is done in a local metric projection, §5.2.)

### 4.1 `sleigh_track` — private point history (v0.3: Field Maps Tracks layer)

Created in ArcGIS Online with **Location Tracking enabled**; use Field Maps' fixed track schema (names to confirm in the spike; typical: timestamp, horizontal accuracy, speed, course, battery, user/session identifiers). The table below is the earlier custom design, retained for the fallback copier; for Tracker map these to the closest native fields (`speed_mps`→speed, `heading_deg`→course, `accuracy_m`→horizontal accuracy, `fix_time`→location timestamp).

Geometry: Point. Capabilities: Query, Create. Editing on, **Track editor/editor tracking on**. Sharing: **Owner only** (not shared).

| Field | Type | Notes |
|---|---|---|
| `OBJECTID` | OID | |
| `route_id` | String(16) | `north`/`south` |
| `fix_time` | Date | device GPS time, UTC |
| `recv_time` | Date | relay receive time |
| `seq` | BigInteger/Integer | device sequence, dedupe |
| `speed_mps` | Double | raw GPS speed (diagnostics only; **not** used for ETA) |
| `heading_deg` | Double | 0–360, nullable |
| `accuracy_m` | Double | horizontal accuracy |
| `quality` | String(8) | `ok` / `poor` |
| `battery_pct` | SmallInteger | nullable, from PWA |
| `source` | String(8) | `pwa` / `tracker` / `sim` |

### 4.2 `sleigh_latest` — public latest position (v0.3: a filtered view of the track layer; the separate layer below is the fallback)

A **real hosted feature layer** (not a view of `sleigh_track`), because a view can filter rows but cannot apply a delay. It is shared **Everyone (public)**, **query-only** (Create/Update/Delete disabled in the *public-facing* capability; the relay edits through the owner's item — see §9.1 for how to keep edit capability off the public URL).

Practical approach: publish `sleigh_latest` as the editable source (private), then create a **hosted feature layer view** of it with Query-only, share the **view** publicly, and keep the source private. The relay writes to the source; viewers read the view. (Option kept as "view of the latest layer", which satisfies the "publicly shared view" requirement while allowing the delayed copy.)

| Field | Type | Notes |
|---|---|---|
| `OBJECTID` | OID | |
| `route_id` | String(16) | unique; one row per route (relay upserts) |
| `fix_time` | Date | time of the *published* (delayed) fix |
| `pub_time` | Date | when relay published it (staleness base) |
| `speed_mps` | Double | for display only |
| `heading_deg` | Double | marker rotation |
| `accuracy_m` | Double | |
| `status` | String(16) | `not_started` / `live` / `paused` / `finished` |
| `seq` | Integer | monotonic; client ignores older |

Geometry: Point, **null** when `not_started`/`finished`/`paused`-hidden.

### 4.3 `route` — pre-solved polyline (public, read-only)

| Field | Type | Notes |
|---|---|---|
| `route_id` | String(16) | |
| `name` | String(64) | "North End" |
| `length_m` | Double | geodesic length |
| `planned_start` | Date | optional, used as pace prior |
| `planned_duration_min` | Integer | optional → prior pace = `length_m / duration` |

Geometry: Polyline, **single part, ordered in direction of travel**, densified so no segment > ~30 m (helps snapping). Z/M not required; chainage computed in code.

### 4.4 `stops` — optional landmarks (public, read-only)

(v0.2) Not required for ETA. Used for progress context ("Santa is in Oak Park") and as tap-target fallback. The layer and fields below are unchanged; it may be empty or omitted.

| Field | Type | Notes |
|---|---|---|
| `stop_id` | String(16) | stable ID, used in URL (`?stop=n-017`) |
| `route_id` | String(16) | |
| `sequence` | Integer | 1..N, strictly follows route direction |
| `label` | String(96) | "Oak Ln & 5th Ave" |
| `neighborhood` | String(64) | grouping/search facet |
| `route_m` | Double | **precomputed chainage** of the stop snapped to the route (set by the publish script, so clients never snap stops) |
| `search_text` | String(160) | lowercase label + aliases for client-side search |
| `dwell_min` | Double | optional, expected stop time at this stop |

Geometry: Point. If neighborhood polygons are added later, they carry the same `route_id` and reference stops.

### 4.5 `event` — config table (public view, owner-edited)

One row per `route_id`. Editable in the AGOL Data tab or Map Viewer, so the kill switch needs no deploy. The relay reads the source; viewers read a public query-only view.

| Field | Type | Notes |
|---|---|---|
| `route_id` | String(16) | |
| `title` | String(64) | |
| `start_utc` / `end_utc` | Date | event window |
| `delay_s` | Integer | display delay |
| `mode` | String(8) | `auto` (use window) / `hidden` / `force_live` (testing only) |
| `message` | String(200) | banner text ("Rescheduled due to weather") |
| `stale_after_s` | Integer | default 90 |
| `eta_mode` | String(12) | `true` / `as_displayed` (§5.7) |

The client treats `event` as advisory for UI state; **the relay enforces** the window by not publishing, so a modified client gains nothing.

### 4.6 Sharing matrix

| Item | Owner | Org | Public | Capabilities exposed |
|---|---|---|---|---|
| `sleigh_track` (source) | ✔ | ✘ | ✘ | Query, Create (relay only) |
| `sleigh_latest` (source) | ✔ | ✘ | ✘ | Query, Update, Create (relay only) |
| `sleigh_latest_view` | ✔ | – | **✔** | **Query only**, `cacheMaxAge` 5–10 s |
| `route`, `stops` (+views) | ✔ | – | **✔** | Query only, `cacheMaxAge` ≥ 1 h |
| `event` (source) | ✔ | ✘ | ✘ | Query, Update (owner/relay) |
| `event_view` | ✔ | – | **✔** | Query only, `cacheMaxAge` ~15 s |
| Basemap API key | ✔ | – | public (referrer-locked) | basemaps only |

Verify during setup: view sharing independent of source sharing; layer **cache control** setting; max query rate. These are checked in the pre-event checklist, not assumed.

## 5. ETA algorithm (client-side, pure module)

Module: `src/eta/` — framework-free TypeScript, no ArcGIS SDK import, runs identically in the browser, Vitest and the simulator.

### 5.1 Inputs / outputs

```ts
type Fix = { t: number; lat: number; lon: number; acc: number; seq: number };
type Route = { points: XY[]; cum: number[]; length: number };   // metres, local projection
type Stop  = { id: string; sequence: number; label: string; m: number };

type TrackerState = 'not_started' | 'live' | 'stale' | 'off_route' | 'finished';
type StopEta =
  | { kind: 'passed' }
  | { kind: 'arriving' }                              // within arriveRadius
  | { kind: 'range'; minMin: number; maxMin: number; stopsAway: number; confidence: 'high'|'low' }
  | { kind: 'unknown'; stopsAway: number };           // pace unreliable / stale / off-route
```

### 5.2 Geometry

- Project route and fixes to a local metric plane. Use an equirectangular projection centred on the route (error < 0.1 % over a few km at this latitude), or WA State Plane South (EPSG 2927) via a tiny pure function. **Never** do distances in Web Mercator (≈ 47 % scale error at 47°N).
- Route is preprocessed once: `cum[i]` = cumulative metres to vertex `i`.

### 5.3 Snapping (chainage tracking)

Residential routes self-overlap and return along the same streets, so a nearest-point snap alone can jump to the wrong pass. Therefore:

```
snap(fix, state):
  window = [state.m - BACK_ALLOW, state.m + FWD_MAX(dt)]      # BACK_ALLOW≈40 m, FWD_MAX = vmax*dt + margin
  candidates = segments overlapping window
  for each: (m_c, dist_c) = project fix onto segment
  pick min of  dist_c + LAMBDA * |m_c - (state.m + expectedAdvance)|    # prefers continuity
  if best.dist > OFF_ROUTE_DIST (≈ max(35 m, 2.5*acc)) -> offRouteCount++ else offRouteCount = 0
  return { m: best.m, dist: best.dist, onRoute: offRouteCount < K }
```

- First fix of the night: global nearest within the whole route restricted to the first 5 % (the truck starts at the start), or ≤ 150 m from start.
- Re-acquisition after off-route: search the whole route, but require 3 consecutive consistent snaps with advancing `m` before accepting.

### 5.4 Progress filter (jitter and reversing)

```
rawM = snap.m
if acc > ACC_MAX (50 m): ignore fix for progress (keep for liveness)
# GPS jitter: progress is monotone-ish
if rawM < state.m:
    if state.m - rawM <= JITTER_BACK (≈ max(15 m, acc)):  m = state.m          # jitter: ignore
    else: reverse candidate; require REVERSE_CONFIRM=3 fixes consistently behind
          before accepting; mark 'reversing' (pace uses max(0,Δ) so reversing never makes pace negative)
else: m = rawM
state.mHigh = max(state.mHigh, m)                      # for "passed" decisions never un-pass a stop
```

Passed-stop rule: stop `s` is `passed` when `mHigh ≥ s.m + PASS_MARGIN(≈ 25 m)`; it stays passed (no flicker back).

### 5.5 Rolling pace (no GPS speed)

```
samples: ring buffer of (t, mHigh) for last WINDOW = 10 min (shorter at start)
pace_win = (mHigh_now - mHigh_at(now-WINDOW)) / (t_now - t_at)     # m/s, includes dwell time at stops
pace_all = mHigh_now / (t_now - t_start)                           # whole-night pace
cover    = min(1, windowSpan / MIN_SPAN(≈3 min))
pace_raw = cover*pace_win + (1-cover)*pace_prior                    # prior = length/planned_duration
pace_ema = EMA(pace_raw, alpha=0.2 per poll, only updated on new fixes)
pace     = max(PACE_FLOOR, pace_ema)                                # PACE_FLOOR ≈ 0.4 m/s (≈ 0.9 mph)
```

Why include dwell: the family cares about wall-clock arrival, and Santa stops at houses; a 10-minute window captures that stop-and-go behaviour. A parked truck for 4 minutes depresses pace and widens the range rather than being ignored.

### 5.6 Range and display smoothing

```
d = stop.m - mHigh                                  # along-route metres remaining (>0)
spread = clamp(0.20 + 0.25*variability + (1-cover)*0.25, 0.2, 0.6)   # variability = stdev of 2-min pace slices / mean
mid  = d / pace
lo   = mid * (1 - spread)
hi   = mid * (1 + spread) + dwellAhead(stop)        # + expected dwell for stops between here and there if provided
bucket: <10 min round to 1 min; 10–30 round to 5; >30 -> "30+ min" (stops away shown instead)
```

Anti-flicker:
1. Compute ETAs only when a **new fix** arrives (not every render).
2. **Countdown between fixes:** displayed range decreases with wall-clock; recompute on a fix and move toward the new value, never jump more than ±1 bucket per update.
3. **Hysteresis:** a new bucketed value is adopted only after 2 consecutive updates agree, except moves *toward* "arriving".
4. **Monotone rule:** the upper bound never increases by more than 1 min unless the vehicle is classified stopped/dwell/off-route.
5. Text: "about 6–9 min" for ≤ 30 min; otherwise "≈ N stops away" and "later this evening".
6. `stopsAway = count(stops with sequence between current and target)`; always shown, since it stays honest when time is uncertain.

### 5.6b ETA to an arbitrary point (v0.2, primary use case)

A "target" is any lat/lon (geocoder result, device location, or map tap), not a stop.

```
makeTarget(lonlat):
  p = toLocal(lonlat)
  passes = all route intervals where distance(p, route) <= PASS_RADIUS     # default 120 m, config
  for each contiguous interval, take the closest-approach chainage m_c and min distance d_c
  # route self-overlaps / returns along streets => multiple passes possible
  return { passes: [{ m: m_c, dist: d_c }], nearestDist }

etaToTarget(target, S):
  upcoming = passes where m_c > S.mHigh - PASS_MARGIN
  if none and S.mHigh past all passes: kind='passed'
  if target.passes empty: kind='no_pass' (show nearestDist: "Santa's route is ~X m from here")
  else use the first upcoming pass as the "stop" in §5.6 (range, stopsAway replaced by "N min of route away"/distance)
```

- "Closest approach" chainage is a **precomputed lookup per target at selection time**, never per poll.
- An address tapped near a pass but across a block still counts as a pass; the card says "Santa passes within ~80 m of here".
- If a target is `passed`, say so and show when Santa passed (`fix_time` of crossing, delay-adjusted).
- Geocoded points can be off the street by tens of metres; `PASS_RADIUS` absorbs it.
- Landmarks (optional `stops`) still use the same `etaToTarget` with their `route_m`.

### 5.7 Delay interaction (`eta_mode`)

The map shows the sleigh where it was `delay_s` ago. Two modes:
- `true` (default, recommended): ETA is for the **real** arrival; `eta = remaining/pace − delay_s`, floored at "arriving soon". Families get accurate timing; position still lags.
- `as_displayed`: ETA is relative to the displayed dot (more internally consistent, but families arrive `delay_s` late).

Open question Q4 asks for your preference.

### 5.8 States and edge cases

| Situation | Detection | Behavior |
|---|---|---|
| Not started | `status=not_started` or now < `start_utc` | "Santa starts at 5:30 PM", countdown, route/stops visible, no sleigh |
| Live | fixes fresh | normal |
| **Stale signal** | `now − pub_time > stale_after_s` (default 90 s, with polling jitter allowance) | "Signal lost — last seen 2 min ago", marker greyed with last position, ETAs → `unknown`, show only stops-away; auto-recover |
| GPS dropout then catch-up | relay flushed backlog → large Δm | accept forward jump if ≤ `vmax*Δt` (vmax≈ 15 m/s), pace window recomputed from timestamps (uses fix time, not arrival time) |
| Off-route / detour | dist > threshold for K=3 fixes | state `off_route`: banner "Santa is taking a detour", ETAs `unknown` (stops-away frozen); on re-join, re-acquire per §5.3; stops skipped by a detour are **not** marked passed unless `mHigh` passes them after rejoin |
| Reversing | §5.4 | marker moves back (animated slowly), pace uses non-negative progress, ETAs widen |
| Stopped | pace_win ≈ 0 for > 3 min | pace floor prevents ÷0; show "Santa is making a stop" and wider range |
| Finished | `mHigh ≥ length − END_MARGIN` (≈ 40 m) for 60 s, or `status=finished` | "Santa has finished — see you next year", all stops passed |
| Duplicate/out-of-order fix | `seq` ≤ last | ignored |
| Clock skew | client clock off | all ETA math uses `server_time − local_time` offset learned from the `fix_time`/response `Date` header; staleness uses server-derived time |

### 5.9 Pseudocode (consolidated)

```
onFix(fix):
  if fix.seq <= S.lastSeq: return
  S.lastSeq = fix.seq; S.lastFixT = fix.t
  proj = toLocal(fix)
  snap = snapToRoute(proj, S)                       # §5.3
  if !snap.onRoute: S.mode='off_route'; emit(); return
  progress = progressFilter(snap, fix.acc, S)       # §5.4
  S.mHigh = max(S.mHigh, progress.m); S.samples.push(fix.t, S.mHigh); trim(10 min)
  S.pace  = computePace(S)                          # §5.5
  if S.mHigh >= route.length - END_MARGIN: S.mode='finished'
  S.mode = 'live' if previously off_route and rejoined
  for stop in stops: stop.eta = etaFor(stop, S)     # §5.6 + smoothing
  emit(state)

onTick(now):  # every 1 s UI / on poll
  if now - S.lastPubT > staleAfter: S.mode='stale'
  recompute display countdown from last fix + elapsed
```

All thresholds live in `src/eta/config.ts` and are covered by unit tests; the simulator can fuzz them.

## 6. Frontend UX

Stack: template's React 19 + MobX stores (one `TrackerStore`), Calcite components, `@arcgis/map-components` (`arcgis-map` as web component), Vite. Template OAuth/sign-in removed (`VITE_SKIP_AUTH` behavior becomes the only path).

- **Layout (mobile-first):** full-bleed map; Calcite bottom sheet (peek/expanded) for status + "Find my street"; compact header with event title and status chip; dark/light via Calcite mode; large touch targets (≥ 44 px).
- **Map:** 2D `arcgis-map`; basemap per §9.3; **route drawn in two parts split at Santa's snapped progress** (`mHigh`): *traveled* = solid muted line, *upcoming* = dashed bright line, updated each poll (split computed client-side by slicing the polyline at chainage; two graphics, not re-querying the layer); Santa as a rotated marker **snapped to the route** and animated along it between polls (display-only interpolation; never runs ahead of the last fix). Optional landmarks (`stops`) as small labeled dots. A selected house shows a pin and "Santa passed here at 6:42 PM" or "in about 6–9 min".
- **Find my house (v0.2):** (1) address search box using the ArcGIS Geocoding service `suggest` → `findAddressCandidates` (`forStorage=false`), restricted with `searchExtent` and `countryCode` to the event area, debounced ≥ 300 ms, minimum 3 chars, results shown only inside the route buffer region; (2) "Use my location" (browser geolocation, requested on tap only); (3) tap the map to drop a pin. Each yields a lat/lon → `makeTarget` (§5.6b). No routing service is called. Selected target persists in `localStorage` and the URL as rounded coordinates (`?at=lat,lon`, rounded to ~10 m) so it is shareable; the address text is never sent to our servers.
- **ETA card:** "Santa passes near 123 Oak Ln in about 6–9 min", with arriving/passed/not-on-route states.
- Geocoder failures (quota, key problem, offline) degrade to tap-the-map/use-my-location with a visible hint.
- **States:** not started / live / signal lost / detour / finished / error (cannot load) with friendly copy; `event.message` banner; `aria-live=polite` for status changes.
- **Data refresh:** cold start = one paged query of the public track view (minimal fields: timestamp, accuracy, geometry), replayed through the ETA module; then poll `where OBJECTID > lastSeen` (or timestamp) with `returnGeometry`, plus `event_view`; `route`/`stops` loaded once per session (HTTP-cached; optionally bundled as a build-time snapshot for instant first paint). Poll every 12 s ± 2 s jitter; `visibilitychange` hidden → pause (or 60 s); on visible → fetch the gap immediately and catch up; error → exponential backoff (to 60 s) with "reconnecting"; honor `Retry-After`. Estimated data usage target: < 1 MB / hour after initial load.
- **Performance:** import Calcite/ArcGIS components individually (as the template does), lazy-load the map, no basemap labels beyond need, `prefers-reduced-motion` respected, test on a throttled 4G profile.
- **Accessibility:** colour is never the only signal; screen-reader text for ETA; Calcite focus states.
- **Reuse as demo:** `src/config.*.ts` holds layer URLs/IDs, event copy, thresholds; a second community is a config change.

## 7. Testing

- **Unit (Vitest):** snapping (self-overlap, return pass), jitter, reversing, pace floor, stale, off-route/rejoin, finished, bucketing/hysteresis, clock skew. Property tests: ETA range is monotone-ish and never negative; `mHigh` never decreases.
- **Simulator (`tools/sim/`, TS CLI):**
  - Inputs: GPX file or recorded JSON track; options `--speed 30x`, `--noise 5m`, scenarios.
  - Scenario profiles: `stop-and-go` (dwell 20–90 s every ~120 m), `dropout` (60–180 s gaps then backlog flush), `detour` (leaves route for N s then rejoins ahead), `reverse`, `jitter`, `late-start`.
  - Targets: (1) in-process, feeding the ETA module for golden-file tests; (2) HTTP to the local relay with `FileStore`; (3) optionally a dev ArcGIS test layer.
  - A synthetic GPX route is generated from the real `route` geometry so it runs without a real drive; a recorded track from a real drive test replaces it before the event.
- **Relay (pytest):** validation, rate limit, window gating, delayed publisher (freeze time), batch ordering, `FileStore`/`ArcGISStore` contract tests (ArcGIS mocked).
- **E2E (Playwright, template config):** states (not started / live / lost / finished) driven by the simulator, find-my-street, mobile viewport, throttled network, tab-hidden backoff.
- **Pre-event rehearsal:** end-to-end dry run against real AGOL layers with `force_live` mode and a staged drive.

## 8. Failure modes

| Failure | Impact | Mitigation |
|---|---|---|
| Phone dies / app killed / screen locks | No fixes | Car power, wake lock, "signal lost" UX, second phone with Tracker or a second PWA token as hot spare |
| Cell dead zone | Gap, then burst | Offline queue; fix-time-based math; accept bounded forward jump |
| Relay down | No updates | Viewers show "signal lost"; PWA queues; health check; restart rebuilds buffer from `sleigh_track` |
| ArcGIS Online degraded | Stale layer | Retry with backoff; viewers keep last data with stale banner |
| Token expiry (relay) | Writes fail | Server-side refresh, alert on repeated 4xx/5xx |
| Viewer traffic spike | Layer throttling | Layer cache control, tiny queries, jittered polling, static route/stops, **fallback**: relay also publishes a ~300-byte `latest.json` to a CDN (open question Q3) |
| Wrong route/stop order | Wrong ETAs | Publish script validates monotone `route_m`, no duplicates, distance sanity |
| Route differs from plan (police detour) | Off-route UX | Detour banner; admin can swap `route` geometry; re-acquire logic |
| Kill switch needed | Safety | `event.mode=hidden` (≤ 15 s to propagate) + `/admin/pause`; relay stops publishing |
| Bad GPS (urban canyon/trees) | Jitter | Accuracy gate, jitter filter, windowed snap |
| Clock errors | Wrong staleness | Server-time offset |

## 9. Security & privacy model

1. **Public attack surface** is limited to read-only views (`sleigh_latest_view`, `route`, `stops`, `event_view`) and the static site. Source layers stay private; the public URL must not expose Create/Update/Delete.
2. **Relay credential:** prefer an ArcGIS **API key credential scoped to specific items** (edit hosted feature layer privilege on `sleigh_track`, `sleigh_latest`, `event` only), or OAuth app credentials (client credentials) — final choice made with the authentication-patterns guidance during implementation. Stored only in relay environment/secret store, never in the repo, never in the browser. Rotated after the event.
3. **Public API key (basemaps + geocoding):** one API key credential, referrer-restricted to the production origin(s), with **only** the Location services > Basemaps and Geocoding privileges (no routing, no analysis, no content/edit privileges), usage alerts and limits. It is public by design (visible in the browser), so abuse mitigation is: referrer lock, minimal scope, client debounce/min chars, `searchExtent`/country restriction, and a pre-event spend alert. Geocoding calls are temporary only (`forStorage=false`); results are never stored. Verify current pricing for temporary geocoding and basemap tiles on your account type before launch (open question Q2). Fallback if abused: rotate the key and fall back to map tap/use-my-location.
4. **Device tokens** hashed at rest, revocable, per-phone; admin endpoints use a separate secret; all over HTTPS; CORS allow-list for the PWA origin only.
5. **Publish only inside the event window; delayed by `delay_s`;** `sleigh_track` (precise, un-delayed) is never public. Optionally coarsen published coordinates to 5 m.
6. **Abuse controls:** rate limits, payload caps, plausibility checks (speed ≤ 25 m/s, jump limits), accuracy gate.
7. **Repo hygiene (public repo):** `.env*` gitignored, secret scanning + push protection enabled, template `.agents` secret-scanning skill used, no ArcGIS item IDs of private items committed (public view IDs only).
8. **Privacy:** no analytics tracking identifiers; no cookies; stop selection stored locally only.
9. Retention: delete `sleigh_track` rows after the event (or keep in private layer) — owner's choice (Q5).

## 10. Open questions

- **Q1 (resolved v0.3)** Ingest: Field Maps Tracker with a temporary named user; relay/PWA only as fallback.
- **Q1c** Pending the spike: can the rolling-time view filter work (§3.0)? If not, which fallback host for the copier (Azure Function vs ArcGIS Notebook task)?
- **Q1b** Hosting is now only the static site (GitHub Pages is enough) unless the fallback copier is needed.
- **Q1d** Does one track layer serve both nights/routes (route chosen by the driver's map/day) or one layer per night?
- **Q1e** Licensing: confirm the Field user type and whether Esri can provide it for a short term; plan the delete-after-event steps.
- **Q2** (resolved in part) Geocoder via referrer-locked API key is chosen. Still open: which account type owns the key (ArcGIS Online vs ArcGIS Location Platform, for free tier/billing) and the spend cap you're comfortable with.
- **Q2b** Should a local address index replace the geocoder later (no address data available today)?
- **Q3** Add a CDN-served `latest.json` fallback for traffic spikes (more code, more resilience), or rely on the AGOL view with cache control?
- **Q4** `eta_mode`: `true` (accurate time, dot lags) or `as_displayed`?
- **Q5** Retain `sleigh_track` after the event (for tuning pace/prior next year) or delete it?
- **Q6** Is the real route already available as a digitized line, or should I solve it once from ordered stops with `route_solve` (your credits, one-time) and hand-correct it? Fircrest publishes the route as images only.
- **Q7** Number of nights per deployment and whether both routes can be live on the same day.
- **Q8** Neighborhood polygons for tap targets now or later?
- **Q9** Branding/copy: Santa icon, city logo, disclaimer text ("times are estimates").

## 11. Plan (after approval)

1. **OpenSpec:** decompose into `proposal → specs (ingest-relay, public-data-layers, eta-engine, tracker-ui, simulator) → design → tasks` under `openspec/changes/santa-tracker-v1`; implement via `openspec-apply-change`.
2. Repo scaffold: strip template auth/demo content, add `tools/sim/`, `scripts/publish-layers` (Python, one-time), shared config. The FastAPI `relay/` is **not** built unless the §3.0 spike fails; the simulator then replays tracks into a local mock layer (JSON/file) or a test hosted layer.
3. **Spike first** (§3.0), then simulator + ETA module with unit tests (test-first).
6. README: setup, how to publish layers, **pre-event checklist** (layers/views sharing verified, cache control, event window, delay, kill-switch rehearsal, phone drive test, battery/charger, spare phone, API key referrers, monitoring, secret rotation).

Branches/commits follow the template's `conventional-branch` / `conventional-commit` skills; the repo will be created public at `github.com/rulsberger/santa-tracker` once you approve.
