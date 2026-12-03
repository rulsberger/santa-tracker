## Why

The tracker runs on synthetic demo routes. The Fircrest Police Department publishes the real sleigh routes only as raster map images (one per night), so there is no machine-readable route to drive the ETA engine or the map. We need a repeatable way to turn those images into street-accurate route data each year.

## What Changes

- Add a Python pipeline (`tools/route-digitizer/`) that converts a published route map image into a street-snapped, ordered route polyline.
- Pipeline steps: georeference the image from control points, fetch the OSM street network, extract the route pixels, map-match them onto street edges, stitch the edges into one ordered path, and export.
- Export a GeoJSON route per night plus a TypeScript module matching the `LonLat[]` input of `Route` (`src/eta/route.ts`).
- Emit a review overlay (route over the original image and over the street network) and a coverage report so a human can check and fix the result.
- Support a manual override file (forced waypoints, excluded edges, direction hints) so corrections are repeatable.
- Wire the generated data to replace the demo routes in a follow-up task, after Wednesday North is validated.

## Capabilities

### New Capabilities
- `route-digitization`: Reproducible conversion of a published route map image into street-snapped route geometry, with validation outputs and manual overrides.

### Modified Capabilities

## Impact

- New directory `tools/route-digitizer/` (Python 3.12, pinned `requirements.txt`) and generated data under `src/data/routes/` and `data/source/`.
- New dependencies are Python only (Pillow, numpy, scikit-image, osmnx/networkx, shapely, pyproj). No change to the npm dependency set.
- Later change: `src/demo/demo.ts` consumes the generated routes. Docs: `README.md` and `.github/copilot-instructions.md`.
- Source images are public city materials, stored with attribution. Route data derives from OSM (ODbL), so attribution is required.
