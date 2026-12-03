## Why

Fircrest's annual Santa Sleigh Ride (two nights, one escorted vehicle) has no live view. Families want to see where Santa is, whether he already passed their house, and (later) roughly when he will arrive, without accounts and without per-request ArcGIS service costs. It is also a reusable ArcGIS demo of community real-time tracking with one vehicle.

## What Changes

- Add a public, anonymous, mobile-first React app: Santa snapped to the route, route split into traveled/upcoming, address search with Not yet / Near / Passed status, Fircrest holiday theme.
- Ingest via Field Maps Tracker (temporary Field user) into a Tracker-enabled hosted layer; viewers read a public query-only view. No server in v1.
- Add a pure-TypeScript progress/ETA engine with cold-start replay, continuity snapping for overlapping routes and spurs, and stale/detour/finished handling.
- Add a route preparation script and a track simulator.
- Remove the template's sign-in flow.
- Full detail: root `SPEC.md` (draft awaiting owner review); archived relay design in `docs/`.

## Capabilities

### New Capabilities
- `public-data-layers`: track view, route, event table schemas and sharing model.
- `route-progress-engine`: snapping, progress, per-address status, later ETA ranges.
- `tracker-ui`: map, address search, states, polling/backoff, Fircrest theme.
- `track-simulator`: replay scenarios for tests and rehearsal.
- `position-source`: source-independent fix feed (history then live, polling, mock).
- `route-preparation`: ordered route polyline pipeline from PD GIS data.

### Modified Capabilities

## Impact

New `tools/sim/`, `scripts/`, `src/eta/` and UI under `src/`; template auth removed. Depends on ArcGIS Online hosted layers, a Field-licensed temporary user, and a Location Platform API key (Basemaps + Geocoding). Spike required before build (SPEC §10).
