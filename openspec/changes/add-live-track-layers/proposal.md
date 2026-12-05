## Why

Live mode currently runs on a synthetic position source (`?demo=live`). The real sleigh position will come from an ArcGIS Track Viewer service, so the map needs to show that service's recorded track and last known position, and the app needs a configurable way to point at it.

## What Changes

- Add an optional `trackServiceUrl` setting to `AppConfig`, set per environment (`config.dev.ts` now, `config.prod.ts` once the production service exists).
- Add `buildTrackLayers(serviceUrl)` in `TrackerMap/layers.ts`: two `FeatureLayer`s, **Track Lines** (sublayer `/2`) and **Last Known Locations** (sublayer `/1`), refreshed every 15 seconds.
- `buildNightsLayers` accepts the URL and adds the layers to both the 2D map and the 3D scene. `setLive` shows them only in live mode; they are hidden in schedule mode.
- Both views pass `getConfig().trackServiceUrl` when they build their layers.
- Follow-up work in this change: style the layers to match the festive look, decide how they relate to the tracker store and ETA engine, and wire the production service.

## Capabilities

### New Capabilities

- `live-track-layers`: how the recorded track and last known position from the Track Viewer service are configured, drawn, refreshed and gated by live mode in both views.

### Modified Capabilities

<!-- None. `live-mode-toggle` (in the address-search-and-live-toggle change) is unchanged: live mode still gates what is visible. -->

## Impact

- Code: `src/types/AppConfig.ts`, `src/config.dev.ts` and `src/config.prod.ts`, `src/components/TrackerMap/layers.ts`, `src/components/TrackerMap/index.tsx`, `src/components/TrackerScene/index.tsx`.
- Network: periodic queries to the Track Viewer feature service while the app is open in live mode.
- Docs: `README.md` configuration section and `.github/copilot-instructions.md` architecture notes.
- Open questions: whether the service needs a token or is public through the proxy URL, what the production service URL is, and whether the last known location should drive the tracker store instead of only being drawn.
