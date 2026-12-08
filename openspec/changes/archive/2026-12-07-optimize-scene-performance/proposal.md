## Why

The 2D map and especially the 3D scene feel clunky. Measured in the live 3D view, the two route layers hold about 1,195 individual graphics, and hiding that one layer raised the frame rate by about 45%, more than any single environment effect. Esri's guidance is to keep graphic counts low, prefer FeatureLayer for larger client-side datasets, leave `qualityProfile` automatic and let users lower it, and measure with `SceneView.performanceInfo`. The app does not yet follow this.

## What Changes

- Draw each night's live route as a few graphics (visited, current, upcoming) instead of one graphic per segment (about 600 per night). Rebuild their geometry only when the tracker crosses a segment boundary.
- Build and draw only the night that is shown. Other nights stay unbuilt (or hidden from the GPU) until selected, so a hidden night costs nothing.
- Stop recreating the sleigh symbol every tick. Update it only when the heading changes by a visible amount.
- Make the 3D environment effects (direct shadows, snow cover, atmosphere, stars) cheaper by default and keep `qualityProfile` automatic. Shadows and snow cover are enabled only where they add value.
- Cap OSM tile requests to the levels OSM serves so the view stops issuing failing level-20 requests.
- Draw routes so they stay visible and aligned over every 3D basemap, including the photorealistic mesh.
- Add a dev-only performance readout (`SceneView.performanceInfo`) so changes can be measured.

## Capabilities

### New Capabilities
- `scene-performance`: bounded graphic counts, no work for hidden nights, no per-tick symbol churn, bounded environment cost and valid tile requests for the 2D and 3D views.

### Modified Capabilities

## Impact

- `src/components/TrackerMap/layers.ts` (`buildNightsContent`, `paintSegments`, `sleighSymbol`, `osmBasemap`)
- `src/components/TrackerScene/index.tsx`, `environment.ts`
- Unit tests for the route graphics and a Playwright check for visible routes. No new dependencies.
