## Context

The tracker's `Route` (`src/eta/route.ts`) takes `LonLat[]` and computes chainage; demo routes in `src/demo/demo.ts` are synthetic. The real routes are two JPEG maps (about 1300x2000 px) from the Fircrest PD page, with black one-way arrows for the main route, red for secondary legs, and a blue START and red END marker. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- A single CLI command regenerates a night's route from inputs under version control.
- Output is reviewable (overlay and report) and correctable (override file).

**Non-Goals:**
- Live position data or the polling source.
- Full automation with no human review; the dense South End needs checking.
- Generic support for arbitrary cities' maps.

## Decisions

- **Python, not TypeScript.** Raster and graph libraries (scikit-image, osmnx, networkx) are mature there; the tool runs offline and is not shipped. Alternative: Node with sharp/turf, which has weaker skeletonization and map-matching support.
- **Layout.** `tools/route-digitizer/` holds the script (`digitize.py`), `requirements.txt`, and per-night inputs in `data/source/<year>/<night>/` (image, `control_points.json`, `overrides.json`). Outputs go to `src/data/routes/<night>.geojson` and `.ts`.
- **Georeferencing by affine fit.** Pick 6-8 control points at street intersections in the image and fit a least-squares affine transform with pyproj/numpy. Residuals gate the run. Affine is adequate because the maps are north-up and orthographic. Alternative: homography, which adds fit risk with no benefit here.
- **Street network from OSM via osmnx**, drive network cached to disk for reproducibility, with the cache file hash recorded in the report. Alternative: Pierce County GIS centerlines, which are likelier more complete but need a per-run download; kept as a swap-in source.
- **Route pixel extraction by color.** Threshold near-black and red in HSV/RGB, remove the large text and legend regions via an ignore-mask in the control file. Skeletonize, then convert pixels to coordinates. Alternative: manual waypoint lists only, kept as the override path.
- **Map matching by edge coverage.** For each OSM edge, sample points along it and mark it traveled if enough samples fall within a pixel-distance tolerance of the route mask. This is robust to line thickness and arrowheads, and it avoids HMM fitting on noisy skeleton paths. Alternative: Esri snap-to-roads or Valhalla map matching on skeleton points, noisier and rate-limited.
- **Ordering as an Eulerian-style walk.** Traveled edges form a subgraph. Find a path from the start node to the end node that covers all required edges, doubling back (via shortest paths) where needed for dead ends and cul-de-sacs. Use arrow direction from overrides where a street is one-way. Gaps are reported, never bridged silently.
- **Export.** GeoJSON LineString with provenance properties, plus a generated `.ts` file exporting `LonLat[]`. Coordinates are rounded to 6 decimals.
- **Tests.** pytest on synthetic fixtures (a small known graph and rendered mask) for the transform, matching and ordering. Not wired into the npm hooks initially.

## Risks / Trade-offs

- [Arrows and red segments confuse color extraction] → treat red as a separate layer, include it only if the override file says so.
- [Route over very short or dense streets matches the wrong parallel street] → tolerance tuned per night, and the overlay report highlights low-confidence edges.
- [OSM is missing or has renamed streets] → report unmatched route pixels and allow forced waypoints.
- [Walk ordering is ambiguous where Santa passes a street twice] → the override file can pin the sequence of waypoints.
- [ODbL attribution obligation] → recorded in output provenance and README.
- [Python tooling in an npm repo] → isolated in `tools/route-digitizer/` with its own venv instructions.
