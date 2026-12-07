## Context

Measured in the live 3D view (headless, software GL, so only relative numbers matter): about 1,195 graphics across the schedule and live layers, 5.5 fps baseline, 8 fps with the live layer hidden. Shadows, snow and atmosphere each cost far less than the graphics. Esri guidance used: prefer FeatureLayer over GraphicsLayer for larger client-side datasets, keep `qualityProfile` automatic and offer a way to lower it, check `performanceInfo`, and note that `snowCover` does not render on draped or tiled layers.

## Goals / Non-Goals

**Goals:** cut graphic count and per-tick work, keep behavior and visuals the same, make routes visible over the mesh.

**Non-Goals:** a user-facing quality setting (deferred), changing the route data, the follow camera (parked).

## Decisions

1. **Group segments by state.** A night's live route becomes three polyline graphics (visited, current, upcoming) built from the segments' chainages with `Route.slice`. `paintSegments` computes the three groups from `mHigh` and only rewrites a graphic when its segment range changed. The current segment is the only one that can change between ticks, and only at boundaries. Alternative: a FeatureLayer with a unique-value renderer and `applyEdits`; rejected, since it adds async edits and a schema for about 1,200 lines that now collapse to six graphics.
2. **Lazy nights.** Graphics for a night are created the first time the night is shown (schedule and live) and stay hidden otherwise. The layer visibility, not a rebuild, switches nights, preserving the "no white flash" rule in `buildNightsContent`.
3. **Heading threshold.** Keep the last applied heading and replace `sleigh.symbol` only when it differs by at least 5 degrees.
4. **Environment.** Leave `qualityProfile` unset. Set `directShadowsEnabled` and `snowCover` according to the active basemap (off for Flat), applied in `applyBasemap` next to the mesh toggle. Weather objects are only recreated when the effect changes (already true).
5. **OSM tile levels.** `osmBasemap()` uses `TileInfo.create({ numLODs: 20 })` (levels 0 to 19), so the view overzooms instead of requesting level 20.
6. **Elevation mode.** Routes use `on-the-ground` (draped) over flat or world-elevation and `absolute-height` raised a few meters, or `relative-to-scene`, only while the mesh shows. The exact mode is verified in the browser, since the mesh surface does not match world-elevation.
7. **Measurement.** A dev-only `?perf` readout logs `view.performanceInfo` and fps, so the numbers above can be reproduced.

## Risks / Trade-offs

- [Regrouping misses a visual state] → Unit-test the grouping against `segmentStatusAt` for boundaries, and keep the existing visited/current/upcoming colors.
- [Lazy building delays the first switch to the other night] → Build the other night in idle time after first render.
- [Draped lines look different over the mesh] → Verify in the browser per basemap, and fall back to the offset elevation mode over the mesh.
