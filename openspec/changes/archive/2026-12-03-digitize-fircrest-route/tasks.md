## 1. Setup

- [x] 1.1 Create `tools/route-digitizer/` with `requirements.txt` (Pillow, numpy, scikit-image, osmnx, networkx, shapely, pyproj, pytest) and a README with venv instructions
- [x] 1.2 Save the 2025 Wednesday and Thursday map images and flyer under `data/source/2025/` with the source URLs and attribution noted
- [x] 1.3 Define the `control_points.json` and `overrides.json` schemas (documented in the tool README)

## 2. Georeferencing

- [x] 2.1 Implement affine fit from control points with per-point and RMS error reporting and a failure threshold
- [x] 2.2 Pick and record 6-8 control points for the Wednesday map; verify the RMS error

## 3. Street network and extraction

- [x] 3.1 Fetch and cache the OSM drive network for the Fircrest boundary and record the cache hash
- [x] 3.2 Extract black route pixels by color with an ignore-mask for text and legend; keep red as a separate layer
- [x] 3.3 Detect START and END marker locations from the blue and red markers

## 4. Matching and ordering

- [x] 4.1 Mark OSM edges as traveled by sampling edges against the route mask with a pixel tolerance
- [x] 4.2 Build the traveled subgraph and compute an ordered start-to-end walk, covering dead ends and honoring one-way overrides
- [x] 4.3 Report unmatched pixels and any gaps; gaps are bridged by shortest street path only when explicitly listed in the report
- [x] 4.4 Apply `overrides.json` (`exclude_streets`, `start_px`, `end_px`) deterministically; forced waypoints and direction overrides are deferred

## 5. Outputs

- [x] 5.1 Write GeoJSON with provenance properties and a generated TypeScript `LonLat[]` module under `src/data/routes/`
- [x] 5.2 Write the overlay image and the review report (length, streets, unmatched pixels, gaps)

## 6. Validation

- [x] 6.1 Add pytest tests on synthetic fixtures for the transform, edge matching and ordering
- [x] 6.2 Run the pipeline for Wednesday North, review the overlay against the source map and fix with overrides
- [x] 6.3 Add a Vitest check that the exported route constructs a `Route` with positive length

## 7. Docs

- [x] 7.1 Update `README.md` and `.github/copilot-instructions.md` with the pipeline, its command and the data layout
- [x] 7.2 Follow-up (separate change): run Thursday South and replace the demo routes in `src/demo/demo.ts`
