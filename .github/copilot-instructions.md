# Copilot Instructions

## Commands

Requires Node 24+ (see `.nvmrc`).

```sh
npm run dev           # dev server at http://localhost:3200
npm run build         # production build → /dist (postbuild copies calcite assets)
npm run serve         # preview the production build
npx oxlint .          # lint (Oxlint; config in .oxlintrc.json)
npm run test:run      # unit tests (Vitest, single run)
npm run test:coverage # unit tests with coverage report
npm run test:e2e      # end-to-end tests (Playwright)
```

## Architecture

React 19 + TypeScript app built with Vite. The UI shell is a single `<calcite-shell>` with:

- **AppHeader** (header slot; the top-left circle always shows a waving Santa (`public/images/santa-avatar.png`, rendered from the licensed model); the Police Department badge (`public/images/fircrest-police-badge.png`, used with the PD's permission, URL in `src/policeBadge.ts`) is an "In partnership with" credit in the footer and a blurb at the top of the HelpDialog; shows the pulsing **LIVE** status chip when live mode is on) - **AppFooter** (footer slot; also shows the active map view's data attribution, mirrored from `view.attributionItems` by `TrackerMap/attribution.ts` because the views use `hideAttribution` and the footer trees would cover the built-in bar) — festive garland and trees, tiled at natural aspect ratio
- **Stage** — positioning context holding **TrackerMap** (2D `<arcgis-map>`: web map item basemap when `VITE_ARCGIS_API_KEY` is set, otherwise OSM tiles; route, stops, sleigh marker; in schedule mode an `<arcgis-search>` for address lookup; the compact **NightSwitcher** and **ViewToggle** chips are slotted under the search via **MapChips**), **TrackerScene** (lazy-loaded 3D `<arcgis-scene>`: `osm-3d` basemap (OSM streets, buildings) over world terrain with a key, or an empty basemap (no tile requests) under the Google photorealistic mesh, with OSM tiles as the fallback if the mesh fails to load (`VITE_GOOGLE_TILES_ENABLED=true` plus `VITE_GOOGLE_TILES_API_KEY`, see `TrackerScene/googleMesh.ts`; no extruded OSM buildings), otherwise flat ground and OSM; sleigh as a 3D cone; both views draw from the shared builder `buildNightsContent` in `TrackerMap/layers.ts`, which draws every night once and only toggles visibility when the night switcher changes (no map rebuild, so no white flash); live mode is the same layers restyled by tracker progress (route segments upcoming/current/visited by `mHigh`, stops) plus the sleigh point; **ViewToggle** switches 2D/3D, default 2D; the old view stays underneath, inert, while the new one fades in via `TrackerMap/reveal.ts` and `StageLayer`, and the 3D chunk is preloaded) and **InfoSheet** (custom overlay: bottom sheet on phones, floating card on wider screens; on the card the **UpcomingStreets** list shows as many upcoming streets as fit without scrolling, measured by `useStreetsAhead`, and scrolls only when passed or the full route are open). The NightSwitcher chip shows in both modes and filters the routes; live mode adds **StatusCard** and **FindMyStreet**, schedule mode adds **ScheduleSummary** (legend of nights and dates)
- **HelpDialog** (modal calcite-dialog: how to find your street, that times are estimates and how they are guessed, the live view and that the start may slip past 5:30). It opens by itself on a first visit once the loader lifts (santa.helpSeen in localStorage; the e2e fixture sets it) and reopens from the ? **HelpButton** chip in **MapChips** (helpOpen in stores/state.ts)
- **ErrorAlert** as an overlaid status component

Both ArcGIS Maps SDK and Calcite Design System are used as **web components**, not React wrappers.

**State management** uses MobX with three singleton store instances:

- `src/stores/state.ts` — global app state (`viewLoaded`, `error`, `followSanta` (3D live camera chase, set by **FollowToggle**, camera logic in `TrackerScene/follow.ts`, which sets the camera every frame from `stores/glide.ts`, the same interpolated sleigh position the map graphics use, so tracker updates never make the sleigh or camera hop; the chase aims `AIM_AHEAD_FRACTION` of its distance ahead of Santa so he sits below the middle of the screen, and holds its height above the ground under him (baked, falling back to `TrackerScene/ground.ts`) rather than a fixed altitude, so hills neither drop it toward the ground nor push him up the screen), `sceneBasemap` (`null` = best available; chosen in the `arcgis-basemap-gallery` inside the **MapTools** panel of `TrackerScene` (shared `Basemap` objects, applied in place by `applyBasemap`); options in `TrackerScene/basemaps.ts`), `liveMode` set once from `?demo=live` via `isDemoLive`, with no UI toggle; `addressPopupOpen` mirrors the map popup so the phone InfoSheet drops to its peek height while it is open)
- `src/stores/tracker.ts` — `TrackerStore` connects a `PositionSource` (`src/source`) to the `RouteTracker` engine (`src/eta`) and exposes `snapshot`. Demo data lives in `src/demo`.
- `src/stores/readiness.ts` — `ReadinessStore`: gates the first reveal. `viewDrawn` (set by `reportSettled` in `TrackerMap/reveal.ts` after the initial `goTo` resolves and the view stops updating), `santaPending` (set by `startSantaNode` until the model loads or fails), `timedOut` (10 s, started from `App`) and a latched `revealed`. Computed `ready` adds the first tracker snapshot in live mode. `revealWhenReady` adds `.view-ready` on first load only when `ready`; `StageGate` is a full-stage progress-bar loader (reindeer and sleigh run along a candy-stripe bar, moved by CSS transitions so it keeps animating while the page renders) whose `progress` and `message` are computed from the load stages (`viewReady`, `viewDrawn`, live tracker snapshot). It shows until `revealed`; 2D/3D switches re-mount it (keyed by a switch counter) and hide it on `VIEW_REVEALED`. The scene waits for terrain and the Google mesh to go idle (20 s cap); under the mesh the basemap is empty (no OSM tiles).
- `src/stores/effects.ts` — `EffectsStore`: Fircrest weather (`src/weather/fircrestWeather.ts`, NWS `api.weather.gov`, polled every 15 min via `startWeather()` from `App`), `snowOverride` (null = automatic; reset when live starts) and computed `snowing`/`effect`. Consumed by `WeatherWidget` (header), `SnowOverlay` (2D canvas) and `TrackerScene` (3D weather and lighting via `TrackerScene/environment.ts`, plus `arcgis-compass`, `arcgis-navigation-toggle`, `arcgis-daylight`). **MapTools** (`src/components/MapTools`) is one Calcite popover with the basemap gallery, time of day (daylight) and, on phones, compass and navigation: an icon button heading the bottom-left stack (with compass, navigation, zoom) on wide screens, a labelled chip in the chip row on phones, where the bottom sheet covers the bottom-left.

**Analytics**: `src/analytics.ts` loads GoatCounter (cookie-free) only in production builds with `VITE_GOATCOUNTER_CODE`, and honors Do Not Track. `trackEvent(name)` counts actions (address result kind, help opened); never pass anything a visitor typed.

**Configuration** is centralized in `src/config.ts`: web map item ID, web scene item ID (`web-scene-id`), portal URL, OAuth app ID, app title/description. `VITE_ARCGIS_API_KEY` (optional, set in a git-ignored `.env*.local`) is applied to `esriConfig.apiKey` in `src/main.tsx`; the private items only load with it (`hasApiKey()` in `TrackerMap/layers.ts`), otherwise OSM + flat ground.

**Animated Santa (live mode)**: shown whenever live mode is on (`?demo=live`), falling back to the cone if `santa.glb` fails to load (`markSantaModelFailed` in `TrackerMap/layers.ts`). The cone draws only in that fallback; with the model, a short leader line joins the "Santa" badge (3D only, `santaPointerSymbol` in `TrackerMap/layers.ts`) to his head, and clicking the badge flies the camera to him (`TrackerScene/santaBadge.ts`, scale 1500, stops Follow). `TrackerScene/santaNode.ts` draws the animated glTF `public/models/santa.glb` with Three.js (`three` dependency, lazy-loaded) inside the SceneView's WebGL context through an ArcGIS `RenderNode` (experimental API), because the SDK cannot play glTF animation clips. He is 15 ft tall, stands on baked ground heights (`src/data/routes/<night>.ground.ts`, terrain every 5 m of chainage from `tools/bake-ground/bake.js`, read by `Route.groundAt` through `smoothedGround` in `stores/glide.ts`, so there is no query lag), falling back to `TrackerScene/ground.ts` (the scene's elevation service, queried every 500 ms; the view's sampler is unreliable while terrain streams in) when pinned with `?at=` or paused, walks continuously while upper-body-only gestures (wave, thumbs up, laugh; arm/head tracks blended over the walk) play every few seconds ( `&clip=<name>` pins one), and is lit by fixed lights so he stays bright at night. Gotchas: Three renders to its own offscreen target with its own depth, composited into the SDK framebuffer (the SDK terrain depth otherwise slices him); his translation lives in the view matrix, not the model matrix (float32 bone matrices tear apart far from the globe center); the viewport is the full drawing buffer, not `camera.viewport`. `santa.glb` and `data/santa-source/` are licensed assets and are git-ignored. Known limitation: the Google mesh's blobby trees can clip him oddly at foliage outlines. Santa does not test against the SDK depth, so he draws over trees and buildings in front of him (an SDK-depth occlusion experiment is written up in `docs/debug.md`). `?at=<lon>,<lat>` is a debug pin that holds Santa at a coordinate (use `&speed=1` so the replay does not finish; Santa vanishes when it ends). `?speed=N` sets the demo replay multiplier (default 12; `1` is real time). The debug **PauseToggle**, shown only with `?pause` (`santaPaused` in `stores/state.ts`) freezes `smoothedSleigh` in `stores/glide.ts`, so Santa, the 2D marker and the follow camera hold still.

**Scene performance**: each night's live route is four polylines (upcoming, visited, current, plus a berry-red next-road line covering the street after the current one) and a fifth `home` line that keeps every pass of Electron Way (hard-coded in `HELD_UNTIL_FINISH`; each night starts and ends there) drawn as upcoming until the route is finished in `buildNightsContent`/`paintSegments` that are rewritten only when the tracker crosses a segment boundary, and the sleigh symbol is replaced only when the heading changes by 5 degrees or more. Snow cover is never used (falling snow only, `snowCover: 'disabled'` as in Esri's `SnowyWeather` docs); direct shadows (`setSceneFlat` in `TrackerScene/environment.ts`) are on only for the Streets 3D basemap, or always in live mode (the Santa render node is skipped by the SDK when the shadow pass is off). The 3D lighting is midday (12:30), not evening, and the flat basemap is offered only without an API key. Leave `qualityProfile` automatic. `npm run dev` with `?perf` shows a dev-only fps and `view.performanceInfo` readout (`TrackerScene/perfReadout.ts`). Tests: `tests/unit/components/RouteGraphics.test.ts`.

**Measured position (live mode, optional):** with a layer URL the live view shows only while a fresh fix is arriving (`state.signal`, set from the tracker snapshot in `App`; `state.liveMode` = go-live flag AND signal); with no fix or a stale one it falls back to the schedule view while the feed keeps polling. `src/source/featureLayer.ts` (`createTrackLayerSource`, a `PollingSource`) reads the newest point of the public feature layer in `VITE_TRACK_LAYER_URL` every 3 s straight from the browser (no proxy; CORS is open on the layer) and maps it to a `Fix` (device `location_timestamp`, `speed` m/s, `horizontal_accuracy`; field names and `VITE_TRACK_POLL_MS`/`VITE_TRACK_STALE_S` configurable, so a QuickCapture layer works). `App` uses it, with `positionKind: 'measured'` and `staleAfterMs` from the config, when live starts by the go-live flag and the URL is set; without it the `EstimatedSource` runs. Field Maps on an unmanaged phone uploads only about every 60 s, so `Glide` dead-reckons: with the tracker's `speedMps`/`anchorT` it keeps advancing the drawn chainage at the last speed (capped at `vMax`, at most `MAX_EXTRAPOLATE_MS` = 70 s, never past the route end), holds rather than going backward when a fix lands behind, and eases onto the fix. `StatusCard` adds "Last seen N ago" on signal lost. The first fix may land anywhere on the route (`startZone: Infinity` in `App`), so a page opened mid-drive still finds Santa; `expectedM` (clock-expected chainage from the night's start and `ASSUMED_PACE_MPS`, about 5 mph, measured on the Dec 16 and 17 drives) makes the tracker take the pass nearest that when the route reaches a spot more than once, and ignore a first fix farther than 1500 m + 50% of the expected chainage from it (a phone parked on a street the route only reaches later). The pace window is 20 min and `NIGHT_MAX_MS` is 4 h. When the car leaves the route the tracker is "lost"; `RouteTracker.reacquire` then waits for two consistent fixes anywhere on the route (candidates not behind `mHigh - backAllow`, within `vMax` of the last good time), picks the pair that fits best, and `mHigh` jumps forward so the skipped streets paint as visited. When the layer's `speed` is 0 or missing, `accept` derives speed from the distance between accepted fixes. `WhereIsSanta` names the real segment street (short stretches the list folds into the previous street still show). `?debuglog` logs every fix and tracker state to the console and `window.__trackerLog`; `?demo=live&real` replays the first recorded test-drive fixes (`src/demo/realDrive.ts`) then a simulated drive. Tests: `tests/unit/featureLayer.test.ts`, `tests/unit/stores/glide.test.ts`, `tests/unit/sparseFeed.test.ts`.

**Schedule and address lookup** (live off, the launch mode): `src/data/schedule.ts` holds the nights (neighborhood, date, color), start time and thresholds in feet. `src/utils/addressLookup.ts` classifies a geocoded point against the nearest route (on route ≤150 ft, nearby ≤800 ft with a dashed connector, too far, or outside Fircrest). `TrackerMap/addressResult.ts` builds the `LocatorSearchSource` (anonymous World geocoder; `singleLineFieldName: 'SingleLine'` is required, the default "Single Line Input" returns a country-level match; no `searchExtent` filter, which returns nothing anonymously), the result marker/connector and the popup. `TrackerMap/popupTheme.ts` themes that popup (berry header, a red/gold/white twinkling SVG light string hung from the header over the body, date card, built-in "Zoom to" bar hidden) by adopting a stylesheet into the view element's shadow root, where the SDK renders it; the SDK overwrites `adoptedStyleSheets` while rendering, so `installPopupTheme` is idempotent and re-run on view ready and before each popup opens. Tests: `tests/unit/utils/addressLookup.test.ts`.

**Route data**: `tools/route-digitizer/` (Python, own `.venv`; see README → Route digitizer) digitizes the city's route map images in `data/source/<year>/<night>/` into `src/data/routes/<night>.{geojson,ts}` (route polyline plus `<night>Segments` progress segments by route chainage). Those files are generated — re-run `.venv\Scripts\python digitize.py --night <night>` (or add `--waypoints <WayPoints.shp>` to route through ordered hand-placed waypoints snapped to the streets, with straight lines where a waypoint is off the network) instead of editing them. Tests: `pytest tools/route-digitizer/tests` and `tests/unit/data/routes.test.ts`.

## Key Conventions

### Web Component Imports

Every Calcite and ArcGIS map component must be individually imported before use — there is no auto-registration:

```ts
import '@esri/calcite-components/dist/components/calcite-shell';
import '@arcgis/map-components/components/arcgis-scene';
```

Calcite CSS is also imported explicitly: `@esri/calcite-components/main.css`.

### MobX Stores

Stores are class instances exported as singletons. Every class member that changes state goes through `action`; every reactive member is `observable`. Components that consume store state must be wrapped with `observer()` from `mobx-react-lite`:

```ts
export const ErrorAlert = observer(() => { ... });
```

Non-observer components read store values only once (static) — this is intentional for components that don't need reactivity.

### Component Structure

Each component lives in `src/components/<ComponentName>/index.tsx`. CSS Modules (`*.module.css`) are used for component-scoped styles; `src/main.css` holds global styles and Calcite CSS variable overrides.

### Dark Mode

Dark/light mode toggles by adding `calcite-mode-dark` / `calcite-mode-light` to both `document.body` and every `.esri-ui` element. The ArcGIS Maps SDK theme is swapped by replacing `href` on the `<link id="arcgis-maps-sdk-theme">` element in `index.html`. The `js.arcgis.com/<major.minor>/` segment is derived at build time from the installed `@arcgis/map-components` version (`arcgis-theme-version.js`: `__ARCGIS_THEME_VERSION__` is injected into the code by `define` and into `index.html` by a Vite plugin), so SDK upgrades need no manual edit.

### Focus Rings

Use the `--focus-outline` and `--focus-halo` tokens from `src/main.css` in `:focus-visible` styles (gold alone is only 2.4:1 on white). Compact chips keep a 44px hit area through an `::after` pseudo-element. The upcoming route is a thin translucent solid line, matched by the `RouteKey` swatch.

### TypeScript

`noImplicitAny: true` — avoid `any` types. ArcGIS SDK types are accessed via the `__esri` global namespace (e.g., `__esri.Layer`). Calcite React types are provided via `src/dependencies.ts`:

```ts
/// <reference types="@esri/calcite-components/dist/types/react" />
```

### Formatting (Oxfmt)

Oxfmt (Prettier-compatible; config in `.oxfmtrc.json`): single quotes, JSX single quotes, 120-char print width, no trailing commas, 2-space indent. Run `npm run format -- <files>` on changed files (`npm run format` with no files rewrites the whole repo) and `npm run format:check` to check.

---

## Common Tasks

- **Point the app at a different map/scene:** set `mapConfig['web-map-id']` in `src/config.dev.ts` and `src/config.prod.ts` (never `config.test.ts`). Also update `applicationTitle`, `applicationDescription` and `applicationId` (OAuth client ID) as needed.
- **Work without signing in:** put `VITE_SKIP_AUTH=true` in a git-ignored `.env.development.local` (loaded only by `npm run dev`, never by `npm run build`; tests get it from `.env.test`). Don't put it in `.env`, which production builds also load.
- **Add a panel:** add content inside `InfoSheet` in `src/components/App/index.tsx`; use Calcite components for controls, custom CSS modules for layout. Update the unit tests and the e2e spec.
- **Add a component:** create `src/components/<Name>/index.tsx` (+ `*.module.css` if styled), wrap with `observer()` only if it reads store values, and add `tests/unit/components/<Name>.test.tsx`.
- **Add app state:** add an `observable` field and an `action` setter to the store in `src/stores/`, register both in `makeObservable`, and cover it in `tests/unit/stores/`.
- **Add a dependency:** `npm install <pkg>`, then update this file and `openspec/config.yaml` if it changes the stack.
- **Tests:** unit tests live in `tests/unit/` (mock `src/config` and ArcGIS modules with `vi.mock`); e2e tests in `tests/e2e/` run against port 3100 with auth skipped. Coverage thresholds are in `vitest.config.ts`.
- **Verify visually:** if a Chrome DevTools MCP server is available (see README), run the dev server with `VITE_SKIP_AUTH=true` (via `.env.development.local`), open `http://localhost:3200`, and check screenshots, console errors and network requests after UI changes.
- **Skills note:** React migration skills (`react18-*`, `react-audit-grep-patterns`, `react19-source-patterns`, `react19-test-patterns`) were removed because this template is already on React 19; add them back from upstream if you need to upgrade an older React app.

## Agent Skills

Two skill directories ship with this template for use by Copilot and other agent tooling:

- **`.agents/skills/`** — general best-practice skills: `conventional-branch`, `conventional-commit`, `dependabot`, `github-actions-hardening`, `premium-frontend-ui`, `react19-concurrent-patterns`, `secret-scanning`, `security-review`.
- **`.github/skills/`** — project-process skills: `esri/calcite-design-patterns` (Calcite UI conventions) and the `openspec-*` skills that drive the OpenSpec propose/apply/archive/explore workflow used for this template's own change management (see `openspec/changes/adopt-agent-best-practice-skills/` for the change that introduced the `.agents/skills/` set and this section).

Each skill's `SKILL.md` frontmatter documents when to use it — agents should consult the relevant skill rather than relying on memory (e.g., use `github-actions-hardening` before editing a workflow file, `conventional-commit`/`conventional-branch` when naming a commit or branch).

## Enforcement Mechanisms

This template layers two different kinds of enforcement, and they are complementary, not redundant:

- **Git hooks (deterministic, blocking)** — Husky's `pre-commit` hook runs `lint-staged` (Oxfmt + Oxlint + related Vitest tests) on staged files, and `pre-push` runs the full unit and e2e suites. These block a commit/push outright on failure, regardless of who or what made the change (human or agent), but only catch what the configured tools check (formatting, lint rules, test failures) — they say nothing about security posture, commit message quality, or branch naming.
- **Agent skills (proactive, non-blocking)** — Skills like `conventional-commit`/`conventional-branch` guide an agent to name things correctly _before_ a hook would ever see them, and skills like `github-actions-hardening`/`secret-scanning`/`security-review` catch classes of issues (unpinned actions, over-scoped tokens, hardcoded secrets, injection flaws) that lint/test tooling doesn't check at all. They shape behavior during generation but do not block anything on their own — an agent (or human) can still commit code that ignores a skill's guidance.

Use both: hooks as the safety net for what's mechanically checkable, skills as the guidance for what requires judgment or domain-specific review.

## Documentation Maintenance

**Every code change should include a documentation review before committing.** Run `/doc-update` (or reference `.github/prompts/doc-update.prompt.md`) to work through the checklist.

### What to update and when

| Change type                                                      | Documents to review                                                                       |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| New component added                                              | `.github/copilot-instructions.md` → Architecture section                                  |
| New MobX store or observable                                     | `.github/copilot-instructions.md` → Architecture → State management                       |
| New config field or env split                                    | `.github/copilot-instructions.md` → Architecture → Configuration                          |
| New npm dependency                                               | `.github/copilot-instructions.md` → relevant section + `openspec/config.yaml` context     |
| New convention established                                       | `.github/copilot-instructions.md` → Key Conventions                                       |
| Skill added/removed under `.agents/skills/` or `.github/skills/` | `.github/copilot-instructions.md` → Agent Skills + `README.md` → Agent Skills & Practices |
| New user-facing feature                                          | `README.md` → Features section                                                            |
| Architecture change                                              | `.github/copilot-instructions.md` → Architecture + `openspec/config.yaml`                 |
| OpenSpec change implemented                                      | Mark tasks complete, update `openspec/changes/<name>/tasks.md`                            |

### What does NOT need a doc update

- Bug fixes that don't change behavior or API surface
- Style/formatting changes
- Test-only changes
- Refactors that preserve the existing documented pattern

### Commit message

Use conventional commits: `type(scope): description`. Common types for this project:

- `feat` — new feature or capability
- `fix` — bug fix
- `docs` — documentation only
- `refactor` — code change, no behavior change
- `test` — test additions or changes
- `chore` — tooling, dependencies, config
