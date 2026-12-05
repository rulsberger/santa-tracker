## Context

Live mode is driven by `TrackerStore` (a `PositionSource` feeding the `RouteTracker`), with a synthetic source for `?demo=live`. The map layers for each night are built once by `buildNightsLayers` in `TrackerMap/layers.ts` and shared by the 2D map and 3D scene; `setLive` flips which layer set is visible. The Track Viewer service (an ArcGIS Online Track Viewer feature service reached through a `utility.arcgis.com/usrsvcs` proxy URL) exposes Last Known Locations (`/1`) and Track Lines (`/2`).

## Goals / Non-Goals

**Goals:**
- Display the service's recorded track and last known position in live mode, in both views.
- Keep it optional and per environment so the schedule-only launch is unaffected.

**Non-Goals:**
- Replacing the synthetic position source or feeding the tracker store/ETA engine from the service (a follow-up decision).
- Styling to match the festive theme (tracked in tasks).
- Authentication changes.

## Decisions

- **Feature layers via `buildNightsLayers`:** the layers are created next to the night layers and share `setLive`, so toggling live never rebuilds the map. Alternative considered: a separate builder called from each view, rejected because 2D and 3D would have to keep their visibility logic in sync.
- **Config field, optional:** `trackServiceUrl?: string` in `AppConfig`, set per environment file. When absent no layers are created, which keeps launch behavior unchanged.
- **15 second refresh:** `refreshInterval: 0.25` minutes keeps the position fresh without hammering the service.
- **Hidden by default:** layers start hidden and are only shown in live mode, so schedule mode never queries them visibly.

## Risks / Trade-offs

- The service URL contains a server identifier and ships in the public bundle; confirm it is meant to be public before using it in production.
- Layers refresh while hidden unless the SDK suspends them; verify no needless requests in schedule mode.
- The proxy URL may require a token or sign-in for some users; failure must not break the map.
- Drawing the service data and the synthetic/tracker-driven sleigh together could show two positions; the relationship needs a decision before launch.
