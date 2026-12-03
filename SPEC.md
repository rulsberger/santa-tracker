# Fircrest Santa Tracker — Engineering Spec (v1.0 draft, for review)

Status: **DRAFT — awaiting owner review. No application code has been written.**
Base: `geoxc-arcgis-template` (React 19, Vite, MobX, Calcite, ArcGIS Maps SDK for JavaScript, OpenSpec). Public repo: `github.com/rulsberger/santa-tracker` (created after approval).
History: the earlier relay/PWA/delay design is preserved in `docs/SPEC-v0.4-archive-relay-fallback.md` and is only used if the spike in §10 fails.

## 1. Summary

A free, anonymous, mobile-first web app for the Fircrest (WA) Santa Sleigh Ride. Families watch Santa move along the planned route in real time, see which part of the route is **already traveled** and which is **still to come**, search their address, and learn whether Santa has **passed their house** — and (phase 2) roughly when he will arrive.

It is an unofficial volunteer project coordinated with Fircrest PD, and doubles as a reusable ArcGIS demo of "community real-time tracking with one vehicle".

### 1.1 Scope

| Phase | Includes |
|---|---|
| **MVP (must ship for the event)** | Live Santa marker snapped to the route; route split into traveled / upcoming; address search (Esri geocoder), "use my location", tap-map; per-house status **Not yet / Santa is near / Passed**; not-started / live / signal-lost / detour / finished states; Fircrest holiday theme; both nights (North, South) |
| **Phase 2 (after MVP is stable)** | ETA ranges ("about 6–9 min"), smoothing/hysteresis, "N min of route away", share link polish |
| **Later / optional** | Display delay, landmark labels, neighborhood polygons, CDN mirror |
| **Non-goals** | User accounts, push notifications, historical playback, native apps, public editing |

### 1.2 Hard constraints (from the brief)

| # | Rule | How |
|---|---|---|
| C1 | Anonymous viewers; one licensed owner (+ one temporary Field user) | Public query-only views; no sign-in in the app (template auth removed) |
| C2 | No Velocity / GeoEvent / stream services | Polling a feature layer |
| C3 | No live routing / network analysis from the browser; route solved once ahead of time | Route comes from PD GIS data (§4.3); ETA is computed along that pre-built line in the browser. **Geocoding is the one allowed live service** (temporary, `forStorage=false`, referrer-locked key) — decision made by the owner |
| C4 | Safe to make public | Query-only public views, no credentials in the browser beyond a scoped public key, kill switch (§9) |
| C5 | Mobile-first, cell data | Minimal payloads, cached static layers, polling backoff, light UI |

## 2. Event facts and assumptions

From the city page and 2025 flyer/maps:

- Fircrest PD "Santa's Sleigh Ride", **two nights**: Wed = **North End**, Thu = **South End**, **5:30 PM**, leaving the "North Pole" (Public Safety Building / Fircrest Park, marked START; route ends at "The End" next to it).
- Participants: Fircrest PD, Tacoma Fire (escort), Tacoma Fire Fighters Local #31. Families "step out, wave hello, and receive sweet treats."
- The route covers whole neighborhoods: **many loops, one-way directions, cul-de-sacs and out-and-back spurs**, and some segments driven twice (shown in red on the South map). It is *not* a simple line. This drives §5.

Assumptions (tell me if wrong):

1. **2026 dates are Wed Dec 9 (North) and Thu Dec 10 (South), 5:30 PM Pacific** — unconfirmed; event is about a week away, so the plan in §10 is deliberately short.
2. ArcGIS Online org with one Creator-level owner; one temporary **Field-licensed named user** for the driver; a separate **ArcGIS Location Platform** account for the public basemap/geocoder key.
3. Fircrest PD can supply the route as GIS lines (shapefile/GDB/PDF with geometry). If not, fallback is digitizing from the maps or recording a rehearsal drive (§4.3).
4. Real-time (no delay) is acceptable: the route is already published and the event is escorted and public. Delay stays a config option.
5. Viewers: up to a few thousand concurrent phones on cell data, mostly iOS/Android browsers.
6. Branding is original (no city logo and no flyer clip-art unless permission is obtained): winter/Christmas theme with bears, evergreen trees and candy canes (§6.4).
7. Time zone `America/Los_Angeles`; timestamps stored UTC.

## 3. Architecture (serverless)

```
Driver phone: Field Maps location sharing (temp Mobile Worker user `santa_claus9`)
      └─▶ org Location Tracking service (private): 0 Tracks, 1 Last Known Locations, 2 Track Lines
               └─ public query-only VIEWS of layers 0 and 1 (filtered to the driver) ─┐
Route layer (PD GIS → one ordered polyline per night)  public, static  ├─▶ Viewer app (static site,
Event table (title/start/end/mode/message) public view, owner-edited    │    React + ArcGIS SDK + Calcite)
Location Platform API key (Basemaps + Geocoding only), referrer-locked ─┘    ETA/progress in the browser
```

- No server in v1. Hosting: static site on GitHub Pages (or any static host).
- The driver installs the free **Field Maps** app, signs in as the temporary user, opens the tracking map and starts location sharing. Field Maps tracks in the background, handles dead zones (uploads when reconnected) and is battery-efficient. (The standalone Tracker app was retired in 2022; "Tracker" in this spec means Field Maps location sharing.)
- The temp user `santa_claus9` is a **Mobile Worker** (license coverage of location sharing to be confirmed in the spike), owns no content, gets any map through a group, and is deleted after the second night (§9, §10).
- The viewer app never writes anything.
- **Why no delay by default:** product value is "has Santa passed my house?" in real time; the route is already public.
- **Fallback (only if the spike fails, §10):** a tiny scheduled copier writes points into a separate public layer, optionally with delay; see the archived spec.

## 4. Data

All hosted in ArcGIS Online, WGS84 storage, owned by the owner account.

### 4.1 Location Tracking service (Esri-defined, fixed schema)

The schema is not ours to design. Enabling location sharing created the org's `Location Tracking` service (owned by the org admin, 30-day retention on ArcGIS Online, points are insert-only, WGS84). Confirmed layers (item fields read from the owner's org):

| Layer | Content | Use in app |
|---|---|---|
| 0 Tracks | point per fix: `objectid`, `globalid`, `activity`, `altitude`, `app_id`, `battery_percentage`, `battery_state`, `course`, `device_id`, `floor`, `horizontal_accuracy`, `location_source`, `location_timestamp`, `session_id`, `signal_strength`, `speed`, `vertical_accuracy`, `created_user`, `created_date`, `last_edited_*`, `level_id` | cold-start replay and catch-up |
| 1 Last Known Locations | one row per user, same fields plus `full_name`, `category` | cheap 12 s polling (one row) |
| 2 Track Lines | per-session aggregates (`count`, `start_time`, `end_time`, min/max/avg stats) | not used in MVP |

Org-wide caveat: the layers are shared by everyone with location sharing. The app never touches the source; it reads only the filtered public views below.

### 4.2 Public views (query-only)

- Create **hosted feature layer views** of layer 0 (`sleigh_tracks_public`) and layer 1 (`sleigh_latest_public`): **query-only** (no create/update/delete, no export), shared with **Everyone** (to be proven in the spike; track views are documented only for group sharing).
- View filter on both: `created_user = 'santa_claus9'` plus a static `location_timestamp >= <event start>` on layer 0 to hide rehearsal data (owner updates it before each night; `session_id` can also separate rehearsal sessions).
- Fields exposed: `objectid`, `location_timestamp`, `horizontal_accuracy`, `speed`, `course` only. Hide user, device, battery, signal, altitude and session fields.
- Polling reads `sleigh_latest_public` (one row); the app fetches `sleigh_tracks_public` once at cold start (paged) and for gap catch-up with `objectid > last`.
- Layer cache control (`cacheMaxAge`) ≈ 5–10 s to protect against viewer load (verify in spike).

### 4.3 Route layer `route` (public, query-only, static)

| Field | Type | Notes |
|---|---|---|
| `route_id` | String(16) | `north`, `south` |
| `name` | String(64) | "North End" |
| `night_label` | String(32) | "Wednesday" |
| `length_m` | Double | computed |
| `planned_start` | Date | optional (event time) |
| `planned_duration_min` | Integer | optional prior pace |

Geometry: **one ordered, directed polyline per night** (single part), densified to ≤ 25 m segments, including every loop, spur and **both legs of out-and-back and repeated passes** (driving order = line order).

Preparation pipeline (script `scripts/prepare-route`, run once by the owner; the only place routing-like logic exists):
1. Input: PD GIS lines (preferred) or a rehearsal drive recorded in Tracker.
2. If segments are unordered: merge/order them into a single path using direction arrows and the PD's start/end; gap tolerance ≤ 10 m; report any gaps/unlinked segments for manual fix in ArcGIS Pro/Map Viewer.
3. Validate: single part, starts at the Public Safety Building and ends at "The End", no teleport jumps, length plausible, no zero-length segments; output `length_m`.
4. Publish to the `route` hosted layer; keep a copy of the source GeoJSON in the repo only if the city agrees to publish it (it is already public as images).

Alternative if PD only has images: trace over road centerlines (Pierce County/Esri roads) using the owner's one-time `route_solve`/snap tools with ordered waypoints, then hand-correct; budget **real time** for this — it is the most labor-intensive step.

### 4.4 Event table `event` (public view, owner-edited, tiny)

Fields: `route_id`, `title`, `start_utc`, `end_utc`, `mode` (`auto` | `hidden` | `force_live`), `message` (banner text, e.g. "Delayed by weather"). The app polls it every ~30 s. Outside `start_utc..end_utc` (± grace) the app shows "not started"/"finished" even if points exist.

### 4.5 Sharing matrix

| Item | Owner | Driver (temp) | Public | Capabilities |
|---|---|---|---|---|
| Location Tracking service (layers 0–2) | ✔ | uploads own points via Field Maps | ✘ | Esri-managed |
| `sleigh_tracks_public`, `sleigh_latest_public` views | ✔ | – | ✔ | Query only |
| `route` (+view) | ✔ | – | ✔ | Query only, long cache |
| `event` (+view) | ✔ | – | ✔ | Query only |
| Track Viewer track view (`a31ef7bb2c69437ea8eddc6cac9c60e6`) | ✔ | – | ✘ (admin use) | Group-shared |
| Public API key | ✔ (Location Platform) | – | in browser, referrer-locked | Basemaps, Geocoding |

## 5. Client logic (pure TypeScript module `src/eta/`, no SDK imports)

Runs identically in the browser, Vitest and the simulator.

### 5.1 Geometry

- Project route and fixes to a local metric plane (equirectangular centred on Fircrest, or EPSG 2927). Never measure in Web Mercator.
- Precompute cumulative chainage `cum[i]` along the route.

### 5.2 Cold start (replay)

On load: download the night's points (minimal fields, paged, PBF; ~2–3k points ≈ 100 KB), sort by timestamp, **replay through the same `onFix` pipeline** to rebuild state (progress `mHigh`, pace). Then poll for new rows (`OBJECTID > last`). Replay is deterministic and unit-tested; it is what makes the "traveled/upcoming" split correct for someone who opens the app at 6:40 PM.

### 5.3 Snapping with continuity (handles overlaps, spurs, cul-de-sacs)

A nearest-point snap fails on this route: streets are driven twice and spurs go out and back along the same pavement.

```
snap(fix, S):
  expected = S.m + S.pace * dt
  window   = [S.m - BACK_ALLOW(40 m), S.m + max(FWD_MIN, VMAX*dt) + margin]
  for each route segment overlapping window:
      (m_c, d_c) = project(fix, segment)
      cost = d_c + LAMBDA * |m_c - expected|          # prefer the pass we are on
  best = min cost
  if best.d_c > OFF_ROUTE_DIST (max(35 m, 2.5*acc)): offCount++ else offCount = 0
  onRoute = offCount < 3
  # first fix: global nearest restricted to the first 150 m (Public Safety Building)
  # re-acquire after off-route: global search; accept after 3 consistent advancing snaps
```

At a cul-de-sac tip both legs are within a few metres; the continuity term plus the 3-fix confirm choose the correct leg. Out-and-back is a *normal forward* move along the polyline, not "reversing".

### 5.4 Progress and "passed"

```
progress(snap, acc, S):
  if acc > 50 m: ignore for progress (keep for liveness)
  if snap.m >= S.m: m = snap.m
  else if S.m - snap.m <= max(15 m, acc): m = S.m                # jitter
  else: require 3 consistent fixes behind before accepting       # real reversal
  S.mHigh = max(S.mHigh, m)                                      # never un-pass
```

Route split for the map: traveled = `[0, mHigh]`, upcoming = `[mHigh, length]`.

### 5.5 Per-address status (MVP)

For a target point (geocoded address, device location, or map tap):

```
passes = contiguous route intervals within PASS_RADIUS (default 100 m, covers geocoder error)
         -> each pass {mStart, mEnd, mClosest, dMin}
no passes                                -> "Santa's route doesn't pass close to this address" (show distance to nearest route)
mHigh < first.mStart - NEAR_M (250 m)    -> NOT YET
first.mStart-NEAR_M <= mHigh <= last.mEnd-> NEAR / HERE ("Santa is on your street now")
mHigh > last.mEnd + PASS_MARGIN (25 m)   -> PASSED (and the time he crossed, from replayed fix times)
```

Spurs and repeated passes: status is NOT YET until the first pass, NEAR during any pass, PASSED only after the **last** pass; copy can say "Santa will pass again." The pass table is computed once when a target is chosen (never per poll). Targets persist in `localStorage` and a share URL as coordinates rounded to ~10 m.

### 5.6 ETA ranges (phase 2)

```
pace_win = Δm over the last 10 min / Δt   (includes dwell at houses; blends in planned pace until 3 min of data)
pace     = max(0.4 m/s, EMA(pace_win, 0.2))                     # floor avoids divide-by-zero
d        = nextPass.mClosest - mHigh
mid      = d / pace ; spread = clamp(0.2 + 0.25*variability + (1-coverage)*0.25, 0.2, 0.6)
range    = [mid*(1-spread), mid*(1+spread)]  -> bucket: <10 min ±1, 10–30 ±5, >30 "30+ min"
```

Anti-flicker: compute on new fixes only; count down with the wall clock between fixes; move at most one bucket per update; adopt a new bucket after 2 consecutive agreeing updates (except toward "arriving"); upper bound never rises > 1 min unless stopped/off-route. Never use instantaneous GPS speed.

### 5.6b Dwell reality

Santa stops at houses; pace includes that. When pace_win ≈ 0 for > 3 min show "Santa is making a stop" and widen the range.

### 5.7 States

| State | Detection | UI |
|---|---|---|
| Not started | now < `start_utc` or no points | countdown + route preview, no Santa |
| Live | newest fix < `stale_after` (90 s) | normal |
| **Signal lost** | newest fix older than `stale_after` | grey marker at last position, "last seen 2 min ago", status/ETA frozen, auto-recovers |
| Catch-up after dropout | burst of old fixes | accepted if forward jump ≤ `VMAX*Δt` (15 m/s); uses fix timestamps, not arrival time |
| **Detour** | off route ≥ 3 fixes | marker at raw GPS in a "detour" style, banner "Santa is taking a detour", progress frozen; stops are not marked passed until `mHigh` advances after re-acquire |
| Finished | `mHigh >= length - 40 m` for 60 s, or now > `end_utc` + grace | "Santa has finished — see you next year!", all houses passed |
| Hidden | `event.mode = hidden` | "Santa isn't riding right now" |

Server-time offset (from the HTTP `Date` header) is used for staleness so wrong phone clocks don't break states.

## 6. Frontend and Fircrest design

### 6.1 Structure

React 19 + MobX `TrackerStore` (stores are observable singletons, components use `observer`), Calcite components, `arcgis-map` web component. Template auth removed; `src/config.*.ts` holds layer URLs, key, event copy, thresholds (so another town = config change).

### 6.2 Screen (mobile-first, one screen)

- Full-bleed 2D map: base map (light, low-contrast so the route stands out), **upcoming route = candy-cane stripe (red/white)**, **traveled route = muted evergreen/gray solid**, Santa sleigh marker snapped to the route and animated along it between polls (display only, never ahead of the last fix), START "North Pole" and END markers.
- Calcite bottom sheet: status chip (Not started / Live / Signal lost / Detour / Finished), last-updated time, **"Find my house"** search field (geocoder suggest, restricted to Fircrest extent, min 3 chars, debounced 300 ms), "Use my location" button (only on tap), tap-map to drop a pin.
- Result card: "**Santa already passed 123 Oak Ln at 6:42 PM**" / "**Not yet — Santa is about N min of route away**" (MVP: distance-based wording like "about half a mile of route"; phase 2: minutes range) / "**Santa is on your street now!**" / "Santa's route doesn't pass close to this address".
- Night switcher (North / Wednesday, South / Thursday) defaulting to the active night.
- Share link (`?night=south&at=lat,lon`).

### 6.3 Data refresh

Cold-start replay (§5.2), then poll every 12 s ± 2 s (`OBJECTID > last`, `returnGeometry`, minimal `outFields`); `event` every 30 s; route layer loaded once and cached; tab hidden → pause (or 60 s), on visible fetch the gap immediately; errors → exponential backoff to 60 s with "reconnecting…"; respect `Retry-After`. Target < 1 MB/hour after first load. Lazy-load the map; import Calcite/ArcGIS components individually (as the template does).

### 6.4 Visual theme (original, Fircrest + Christmas)

The look and feel follows the Stitch mockup; see `docs/design/ui-brief.md` for the token mapping, Calcite component mapping, and the list of mockup features that are dropped or changed. Summary:

- Palette: **evergreen** header and brand (`#14452F`), **berry red** accents and traveled route (`#9B1B24`), **gold** highlights (`#D99B26`), snow-white and winter-sky surfaces. Check contrast (WCAG AA) for text and map symbols; never rely on color alone (patterns/labels too).
- Type: Lora for headings, DM Sans for body, JetBrains Mono for the clock, all self-hosted. Calcite icons instead of Material Symbols.
- Motifs: **bears** (friendly mascot in empty/loading/"not started" states, e.g., a sleepy bear waiting), **evergreen trees** (park/landmarks, loading dots), **candy-cane** striped route and progress bar, gentle falling-snow header (respect `prefers-reduced-motion`, disabled on low-power).
- Title: "Fircrest Santa Tracker"; subline "Santa's Sleigh Ride — Fircrest Police Department" **only if the PD approves** the use of its name/logo; otherwise "A community companion to the Fircrest Santa Sleigh Ride". Footer: "Estimated and unofficial; follow the police escort and stay safe near the roadway." Include participation credits only with approval.
- Assets: all art is original or properly licensed (no flyer clip-art, no city logo without permission).
- Accessibility: 44 px touch targets, `aria-live=polite` status changes, screen-reader text for results, keyboard focus states.

## 7. Testing

- **Unit (Vitest):** snapping on synthetic routes with a cul-de-sac out-and-back, a repeated pass, and a loop; jitter; real reversal; off-route and re-acquire; replay equals live (same final state); pass-status table (NOT YET / NEAR / PASSED incl. spurs); stale/finished; clock skew; later: pace floor, bucketing, hysteresis. Properties: `mHigh` never decreases; status never regresses.
- **Simulator `tools/sim/`:** replays a GPX/recorded track (initially synthesized from the real `route`) at N× speed with scenarios: stop-and-go (dwell at houses), GPS dropout with backlog burst, mid-route detour and rejoin, jitter, a late start. Targets: in-process (golden tests), a local mock layer (file/JSON server speaking the feature-service query shape), and optionally a test hosted layer.
- **E2E (Playwright, template config):** mobile viewport + throttled network: not started → live → signal lost → finished; address search with the geocoder mocked; passed/not-yet card; hidden-tab polling.
- **Field test:** drive a real rehearsal with Field Maps on the driver's phone: update interval, background reliability, latency, battery, cold-start load time.
- **Load check:** many simulated viewers hitting the public view with realistic cache settings.

## 8. Failure modes

| Failure | Impact | Mitigation |
|---|---|---|
| Driver phone dies / Tracker stops | Signal lost | Charger, "keep screen/GPS" setup, spare phone with Tracker on a second Field seat if available, signal-lost UX |
| Cell dead zone | Gap then burst | Tracker buffers; timestamps used; bounded forward jump |
| Public view not shareable / filter unsupported | No data | Spike; fallback copier |
| Viewer spike throttles AGOL | Stale/failed loads | Cache control, small paged queries, jittered polling, optional static JSON mirror |
| Route geometry wrong/unordered | Wrong status | Prep script validation + rehearsal + visual QA overlay vs PD map |
| Santa deviates from plan | Off-route | Detour UX, re-acquire, update the route layer between nights if needed |
| Geocoder quota/key issue | No search | Use my location / tap map still work; key scope + alerts; rotate key |
| Bad GPS | Jitter | Accuracy gate, jitter filter, continuity snapping |
| Need to stop publishing | Safety | `event.mode=hidden`, unshare the view, or the driver stops tracking |
| Weather/cancellation | Confusion | `event.message` banner |

## 9. Security and privacy

1. Public surface = query-only views, a static site, and a public key. Sources stay private; no edit capability on public URLs.
2. **Driver account:** temporary named user, minimal custom role, owns nothing, MFA decision documented (see §10), password reset before handoff, **deleted after the final night**. Never share the owner login.
3. **Public key (Location Platform):** only Basemaps + Geocoding privileges, referrer-restricted to the production origin(s), usage alerts/caps, rotated/deleted after the season. It is visible in the browser by design.
4. Geocoding is temporary only (`forStorage=false`); results never stored. **Typed address text is sent to Esri's geocoder**; our app does not log or store it. Selected targets live only in the user's `localStorage`/URL. State this in a short privacy note in the footer.
5. Real-time location of an escorted community vehicle is public by design; mitigations: query-only view, no user/device/battery fields exposed, hiding by `event.mode` and unsharing, optional delay later.
6. Repo hygiene (public repo): `.env*` ignored, secret scanning + push protection on, no private item IDs/keys committed, template security skills followed.
7. Retention: clean rehearsal data before each night; delete or archive the track layer after the event (owner's choice).

## 10. Plan and spike

Timeline is tight if the event is next week. Critical path in order:

1. **Today:** confirm dates; request PD route GIS data; get Field user type/pricing from Esri/org admin (licensing is the long pole); create the Location Platform account/key.
2. **Spike (½ day, needs owner approval to create items in your org):** create a Tracker-enabled track layer, public query-only view with a static filter, confirm anonymous query + cache behavior, create the temp user/role and run Tracker on a real phone. Go/no-go for §3.
3. **Route prep:** run `prepare-route`, publish `route` for both nights, QA against the PD maps.
4. **MVP build via OpenSpec** (`proposal → specs → design → tasks` in `openspec/changes/santa-tracker-v1`): ETA/progress module + tests first, simulator, then UI + theme.
5. **Rehearsal drive** and load check; fix; **pre-event checklist** (in README): layers/views sharing verified, view filter date set, event table times set, key referrers, spend alert, driver account/role, phone charger/mount, spare phone, kill-switch rehearsal, share link tested on iOS/Android, route QA, rehearsal data cleaned.
6. After the event: delete the temp user, rotate/delete the key, archive/delete track data.

## 11. Open questions

- Q1 Confirm 2026 dates/times and the order of nights.
- Q2 Can the PD give ordered route lines, or only unordered segments/PDF? (Ordered start→end per night is ideal.)
- Q3 Which Field user type, price/term, and does a one-week license exist? Does MFA apply to the driver account?
- Q4 Is PD/city okay with its name, logo and the Tacoma Fire credit in the app? (Otherwise neutral "community companion" wording.)
- Q5 Which Location Platform account will own the public key, and what spend cap is acceptable?
- Q6 Retain or delete track data after the event?
- Q7 Do you want an "arriving" visual (confetti/snow burst) when Santa reaches the selected house?
- Q8 Candy/safety copy and any translated languages (e.g., Spanish)?

## 12. Decisions since v1.0 (implementation log)

1. **Basemap:** OpenStreetMap raster tiles in the 2D map, so anonymous viewers never call a metered Esri service and no key is exposed. This replaces the Location Platform basemap key in §3/§9 (attribution "© OpenStreetMap contributors" is shown). Revisit if tile-usage policy or cost becomes a concern.
2. **Geocoding:** none in the browser. "Find my street" selects from the route's stop list (chip or map tap) and shows an ETA range plus stops-away. Address search is deferred.
3. **City boundary:** Fircrest limits come from the WA Office of Financial Management city-limits layer (WSDOT `Shared/PoliAdminBndryData`, layer 1), queried once and bundled as static data (`src/data/fircrestBoundary.ts`). No runtime request.
4. **Both nights visible:** the map shows both routes by default, each annotated with its night and date; the active night is highlighted and a North/South switcher selects it. Dates in the demo (Wed Dec 9, Thu Dec 10) are placeholders pending Q1.
5. **Custom bottom sheet** instead of `calcite-shell-panel` (phones: peek/half/full snap heights; wider screens: floating card). Calcite is kept for icons and controls.
6. **Ingest** is still tabled; the UI runs on a swappable `PositionSource` backed by a mock until the path is decided.