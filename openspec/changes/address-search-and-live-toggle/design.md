## Context

See proposal.md. Today the app tracks one selected night at a time (`NightSwitcher`), `FindMyStreet` offers a chip list
of stops with ETAs, and `TrackerStore` connects a demo `PositionSource` to the `RouteTracker`. Routes are generated
GeoJSON in `src/data/routes/<night>.{geojson,ts}`; `src/data/fircrestBoundary.ts` holds the city boundary. Both map and
scene build layers via `TrackerMap/layers.ts`.

## Goals / Non-Goals

**Goals:**
- Useful launch experience with no live feed (schedule mode is the default).
- Live mode demoable with synthetic data behind `?demo=live`, ready to enable later by changing one gate.

**Non-Goals:**
- Real position ingest, ETAs in schedule mode, per-address time windows beyond "after 5:30 pm".
- 3D popup/connector parity (2D first; scene shows routes only unless trivial).

## Decisions

- **Nearest-route matching, not polygons.** Neighborhood polygons overlap. Use `geometryEngine.nearestCoordinate` on
  each night's polyline (planar or geodesic in a projected CRS) and compare distances. Alternative (polygon
  containment) rejected because of the overlap.
- **Distances in feet.** Compute in meters, convert to feet for display and for thresholds. Thresholds
  (`onRouteFt` 150, `nearbyFt` 800, `tieFt` 50) live in config as named constants. Rounded to 10 ft for display.
- **Pure classification module** (`src/utils/addressLookup.ts` or similar): input = point + route geometries + boundary;
  output = `{ kind: 'on-route' | 'nearby' | 'too-far' | 'outside', night(s), distanceFt, nearestPoint }`. Keeps the
  logic unit-testable without the SDK where possible.
- **Static schedule in config.** `nights: { wednesday: { date: '2026-12-16', neighborhood: 'North End' }, thursday: {...} }`
  and `startTime: '5:30 pm'`. Not per-env.
- **Search component.** `arcgis-search` with a Fircrest-bounded extent and country/location bias; result handled via its
  `arcgisComplete`/select event. Default popup suppressed; app renders its own popup content in a Calcite-styled
  `view.popup`, or an overlay in `InfoSheet` if the SDK popup proves awkward on phones. Final choice during
  implementation; the spec is satisfied either way.
- **Live state.** New `liveMode` observable plus `liveEnabled` (derived from `demo=live` via `URLHashParams`-style
  query parsing) in `src/stores/state.ts`, with an action setter. Live Off ⇒ `TrackerStore` position updates and the
  sleigh layer are not rendered; both route layers render. Live On ⇒ existing single-night behavior. `NightSwitcher` shows in both modes and filters the routes (all nights or one); `FindMyStreet` and `StatusCard` are live-only.
- **Toggle UI.** `calcite-switch` (or labelled button) in the header next to the status pill, `disabled` unless
  `liveEnabled`, with a `calcite-tooltip` hint.
- **FindMyStreet.** Chip picker remains only in live mode for ETAs; address search is the primary flow in schedule
  mode.

## Risks / Trade-offs

- [Geocoder returns an address in Fircrest that is off by a block] → 150 ft on-route band absorbs normal error; "nearby"
  messaging covers the rest.
- [Both routes are drawn at once, cluttering the map] → distinct colors, legend, and thin lines; segments only used in
  live mode.
- [Search scoping depends on the geocoder's extent filters] → also check the result against the boundary polygon so
  "outside Fircrest" is authoritative.
- [Demo flag discoverable by anyone] → harmless; only synthetic data is exposed.

## Open Questions

- Which night color palette to use (decide during implementation from Calcite tokens).
