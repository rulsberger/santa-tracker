# ArcGIS app template

Application template using [ArcGIS Maps SDK for JavaScript](https://developers.arcgis.com/javascript/index.html), [React](https://react.dev/) and [Calcite](https://developers.arcgis.com/calcite-design-system/components/).

[View it live](<>)

[![application screenshot](./public/screenshot.png)](<>)

## Features

- Authentication
- State management with [MobX](https://mobx.js.org/README.html)
- Animations with [Motion](https://motion.dev/docs)
- Real sleigh routes digitized from the city's published maps (see [Route digitizer](#route-digitizer))
- Address search: residents look up their address to see which neighborhood and night Santa visits (North End Wed, Dec 16; South End Thu, Dec 17; after 5:30 pm), matched to the nearest route with the distance in feet
- Live view: no toggle. Open the app with `?demo=live` to show the live view (sleigh, ETAs, status card) with synthetic data; a pulsing red LIVE chip in the header marks it. Without the parameter, visitors only see the schedule and address lookup
- 2D map and 3D scene from ArcGIS Online items when an API key is configured, with an OpenStreetMap fallback
- Loader (first load and every 2D/3D switch): a full-stage progress-bar loader (reindeer and a sleigh run along the bar, with rotating messages tied to the load stages) covers the map until the view has drawn and settled at the main zoom (plus, in live mode, the first tracker update and the Santa model), so there is no render-then-redraw; it gives up after 10 s
- 3D live view: a **Follow Santa** switch in the "Where is Santa?" panel makes the camera chase the sleigh (the sleigh and camera glide continuously between position updates; heading follows the route; dragging, scrolling or keys, changing night, or leaving live 3D turns it off), a labeled "Santa" pointer floats over the sleigh, and a collapsed basemap gallery above the daylight control switches between Photorealistic (Google mesh, when configured), Streets 3D (flat OSM only when there is no API key)
- Animated Santa: in the live 3D view a 15 ft tall animated Santa (walking, waving, thumbs up, laughing) replaces the sleigh cone, drawn with Three.js inside the scene through an ArcGIS `RenderNode` (see [docs/animated-gltf-in-arcgis-scene.md](docs/animated-gltf-in-arcgis-scene.md)). The model `public/models/santa.glb` is a licensed, git-ignored asset: place it there before `npm run build` to include him in a deployed build; without it the cone is used. A **Pause Santa** switch (shown only with `?pause`) freezes him, and `?speed=N` sets the demo replay speed (default 12, `1` is real time). He draws on top of trees and buildings in front of him
- Winter effects: midday sun lighting, shadows, atmosphere and stars, plus compass, navigation and daylight controls in 3D; snowfall in both views (3D `SnowyWeather`, 2D canvas overlay). Snow starts with the parade in live mode and follows real snow otherwise; a header widget shows current Fircrest weather from the National Weather Service (`api.weather.gov`, no key) with a Snow switch. Snow is off for `prefers-reduced-motion` unless chosen

## Route digitizer

`tools/route-digitizer/` is a Python pipeline that turns the Fircrest PD's raster route maps into street-accurate data. It georeferences the map from control points, extracts the black route lines, snaps them to OpenStreetMap street centerlines, orders them into one continuous start-to-end walk and writes `src/data/routes/<night>.geojson` and `<night>.ts` (generated, do not edit). Each file also exports <night>Segments (RouteSegment[]: id, street, chainage range): intersection-to-intersection pieces, with blocks over 100 m split into equal parts (--max-segment-m). They are defined by distance along the route, so a street driven twice has separate segments.

```sh
cd tools/route-digitizer
py -3.12 -m venv .venv && .venv\Scripts\pip install -r requirements.txt   # once
.venv\Scripts\python digitize.py --night wednesday                        # regenerate a night from the map image
.venv\Scripts\python digitize.py --night wednesday --waypoints path\to\WayPoints.shp   # or from ordered waypoints
.venv\Scripts\python -m pytest tests                                      # pipeline tests
```

**Waypoints (preferred when available).** `--waypoints` takes a point shapefile with fields `Day` (starts with the night name) and `Order_` (visit order). Each point snaps to the nearest street node and consecutive points are joined by the shortest street path, so waypoints don't need to hit every intersection. Points more than 25 m from any street (roads missing from OSM) are joined to their neighbours with straight lines. The report lists snap distances, `far_snaps` and `off_network_waypoints`, and the review image (`output/<night>_review.png`) shows the network, route, waypoints and snap lines.

Inputs live in `data/source/<year>/<night>/` (`map.jpg`, `control_points.json`, optional `overrides.json` with `exclude_streets`, `start_px`, `end_px`; `include_red: true` in `control_points.json` also traces the red secondary legs). Set `OVERPASS_URL` to use another Overpass mirror when fetching OSM data. Each run writes a review overlay (`output/<night>_review.png`) and report (`output/<night>_report.json`: length, streets, unmatched pixels, bridged gaps); check the overlay against the source map. Street geometry is © OpenStreetMap contributors (ODbL). Limitation: the maps show which streets are driven and their one-way arrows, not the exact chronological order, so the order is a plausible traversal.

## Agent Skills & Practices

This template ships two Copilot agent-skill directories so best practices travel with every project forked from it:

- **`.agents/skills/`** — general best-practice skills: `conventional-branch`, `conventional-commit`, `dependabot`, `github-actions-hardening`, `premium-frontend-ui`, `react19-concurrent-patterns`, `secret-scanning`, `security-review`.
- **`.github/skills/`** — project-process skills: `esri/calcite-design-patterns` (Calcite UI conventions) and the `openspec-*` skills that drive this template's OpenSpec propose/apply/archive/explore workflow.

See [`.github/copilot-instructions.md`](.github/copilot-instructions.md) for how these skills relate to the project's git hooks (Husky pre-commit/pre-push) and the documentation-maintenance workflow.

## Instructions

You need to have [git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 24 or newer (see `.nvmrc`; npm is included) installed on your machine.
Clone this repository to your computer with the following command:

```sh
git clone git@github.com:esri-codehub/geoxc-arcgis-template.git
```

Install the modules that are need to run the app:

```sh
npm install
```

Now you can start the vite development server to test the app on your local machine:

```sh
# it will start a server instance and begin listening for connections from localhost on port 3000
npm run dev
```

To build/deploy the app, you can simply run:

```sh
# it will place all files needed for deployment into the /dist directory
npm run build
```

Copy the content of the `/dist` directory to the server where you want to deploy the application.

### Deploying with Netlify

The site deploys through Netlify's Git integration, configured by `netlify.toml` (build `npm run build`, publish `dist`, Node 24, SPA fallback, immutable caching for `/assets/*`, no-cache for `index.html` and `live.json`). Every push to `main` publishes production and every pull request gets a deploy preview.

Set these environment variables in the Netlify site (_Site configuration → Environment variables_). Without them the build still passes and the 3D scene falls back to flat OSM:

- `VITE_ARCGIS_API_KEY`
- `VITE_GOOGLE_TILES_API_KEY`
- `VITE_GOOGLE_TILES_ENABLED` (`true`)
- `VITE_GOATCOUNTER_CODE` (your GoatCounter site code; cookie-free visit counts in production builds only, skipped when the browser sends Do Not Track; the footer then says visits are counted)
- `SANTA_MODEL_URL` (optional): where the build downloads the licensed, git-ignored `santa.glb` from (`scripts/fetch-santa-model.mjs`, run after `npm run build`). For example `https://labsdev.esri.com/santa-tracker/models/santa.glb`.

These are bundled into public JS, so restrict both keys by referrer to the production domains and the preview pattern `https://*--fircrestsantatracker.netlify.app/*`.

Without `SANTA_MODEL_URL` the build logs that the model was skipped and live mode shows the sleigh cone. A failed download fails the build.

## Configure the app

The template ships with placeholder values. Before it does anything useful for you:

1. **Playwright browser (once, for e2e tests and the pre-push hook):** `npx playwright install chromium`
2. **Pick your web map / scene.** In `src/config.dev.ts` and `src/config.prod.ts`, set `mapConfig['web-map-id']` to your portal item ID. `portalUrl` is your ArcGIS Online or Enterprise portal.
3. **Register an OAuth application** so users can sign in: in your portal go to _Content → New item → Developer credentials_ (or _Application_), add `http://localhost:3200` as a redirect URI for development and your deployed URL for production, and copy the **Client ID** into `applicationId`.
4. **Or skip sign-in while exploring:** create a git-ignored `.env.development.local` file containing `VITE_SKIP_AUTH=true`. Vite loads it only for `npm run dev`, so production builds are unaffected (don't put the flag in `.env`, which builds also read). Tests already do this through `.env.test`.
5. Set `applicationTitle` and `applicationDescription`; they appear in the header.
6. **Optional API key:** to load the private map and scene items (`web-map-id`, `web-scene-id`), put `VITE_ARCGIS_API_KEY=<key>` in `.env.development.local` (dev) and as a build secret (production). Never commit it. The key ships in the public bundle, so restrict it by referrer and to the services it needs. Without a key the app uses OpenStreetMap tiles and flat ground. Address search works without a key. The 3D view uses the `osm-3d` basemap over world terrain. To use Google's photorealistic mesh instead (flat OSM tiles underneath, no extruded OSM buildings), set `VITE_GOOGLE_TILES_API_KEY=<key>` (Map Tiles API enabled, restricted by referrer) and `VITE_GOOGLE_TILES_ENABLED=true` the same way; see `TrackerScene/googleMesh.ts`.
7. **Optional live position:** the sleigh follows the clock estimate unless `VITE_TRACK_LAYER_URL` points at a public hosted feature layer holding the device's newest position (for example the Field Maps location-sharing view, `.../FeatureServer/1`). While live (see `public/live.json`) the browser polls the newest point every 3 s (`VITE_TRACK_POLL_MS`) by its device timestamp. Field names default to the Field Maps ones (`VITE_TRACK_FIELD_TIME`, `_SPEED`, `_ACCURACY` override them, so a QuickCapture point layer works too), and `VITE_TRACK_STALE_S` (default 150) is how long without a fix counts as signal lost. Field Maps uploads only about every 60 s on phones without MDM, so the sleigh keeps moving along the route at the last reported speed (up to 70 s) between fixes. The first fix may land anywhere on the route (a page opened mid-drive still finds Santa); where the route passes the same street twice, it takes the pass nearest where the clock says he should be, and ignores a phone parked somewhere the route only reaches much later. The real Dec 16 and 17 drives averaged about 5 mph (`ASSUMED_MPH`). To test a drive on a few streets, run `npm run dev` with the URL set and `{ "live": true }` in `public/live.json` (don't commit it).

Which file is used depends on the Vite mode: `npm run dev` → `config.dev.ts`, `npm run build` → `config.prod.ts`, tests → `config.test.ts` (safe placeholders, never edit).

## Development workflow

| Command                 | What it does                                                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`          | Lint with [Oxlint](https://oxc.rs/docs/guide/usage/linter) (`.oxlintrc.json`)                                                                                          |
| `npm run format`        | Format with [Oxfmt](https://oxc.rs/docs/guide/usage/formatter) (`.oxfmtrc.json`); pass files (`npm run format -- <files>`), since with none it rewrites the whole repo |
| `npm run format:check`  | Check formatting without writing                                                                                                                                       |
| `npm run typecheck`     | Type-check with TypeScript 7 (`tsc --noEmit`)                                                                                                                          |
| `npm run test:run`      | Unit tests (Vitest, single run)                                                                                                                                        |
| `npm run test:coverage` | Unit tests with a coverage report                                                                                                                                      |
| `npm run test:e2e`      | End-to-end tests (Playwright, served on port 3100)                                                                                                                     |

Git hooks (Husky) run automatically: `pre-commit` runs Oxfmt, Oxlint and the related unit tests on staged files, and `pre-push` runs the full unit and e2e suites. CI runs lint, typecheck, tests and the build.

Notes:

- The dev server uses port 3000; e2e tests use a dedicated port (3100) with `--strictPort`, so they don't collide with the default dev server. Locally, Playwright reuses any server already listening on 3100 (`reuseExistingServer`), so stop other apps on that port before running `npm run test:e2e`.
- Edit `src/config.prod.ts` (used by `npm run build`) and `src/config.dev.ts` (used by `npm run dev`) to set the web map item, portal URL and OAuth application ID. `src/config.ts` only selects the file by Vite mode.
- Changes are planned with [OpenSpec](openspec/); see `.github/copilot-instructions.md` for conventions.

## Working with an AI coding agent

You don't need to understand the whole stack to build on this template. Agents (GitHub Copilot, Claude Code, Cursor and others) read [`AGENTS.md`](AGENTS.md) and [`.github/copilot-instructions.md`](.github/copilot-instructions.md), which describe the architecture, conventions and common tasks. Try prompts like:

- "Change the app to use web map `<item id>` and rename it to `<title>`."
- "Switch the app from the 3D scene to a 2D map."
- "Add a panel to the tool panel that lists the layers in the map."
- "Add a MobX store field for the selected feature and show it in a panel."

Tips:

- Ask the agent to run `npm run lint`, `npm run typecheck`, `npm run test:run` and `npm run test:e2e` before it finishes. The hooks only partly cover this: `pre-commit` runs Oxfmt, Oxlint and related unit tests on staged files, and `pre-push` runs the unit and e2e suites. Neither runs `npm run typecheck` (Vitest doesn't type-check), so type errors are only caught by running it explicitly or by CI.
- For larger changes, use the OpenSpec workflow (`/opsx-propose`, then `/opsx-apply`, then `/opsx-archive`) so the plan is written down and reviewed before code is written.
- Review what the agent produced. Hooks check formatting, lint and tests, not whether the feature is what you wanted.

### Recommended: Chrome DevTools MCP

Map apps are visual, so let the agent see the running app. The [Chrome DevTools MCP server](https://github.com/ChromeDevTools/chrome-devtools-mcp) lets an agent open `http://localhost:3200`, take screenshots and DOM snapshots, read console errors and network requests (useful for failing portal or OAuth calls), and check performance. Add it to your agent's MCP configuration:

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest"]
    }
  }
}
```

Then ask, for example: "Start the dev server, open the app, and tell me about any console errors." Run it with `VITE_SKIP_AUTH=true` (via `.env.development.local`) so the agent isn't blocked by the sign-in page.

## Issues

Find a bug or want to request a new feature? Please let us know by submitting an issue.

## Contributing

Esri welcomes contributions from anyone and everyone. Please see our [guidelines for contributing](https://github.com/esri/contributing).

## Licensing

Copyright 2022 Esri

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

A copy of the license is available in the repository's [license](LICENSE.txt) file.
