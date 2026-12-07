## 1. Measure

- [ ] 1.1 Add a dev-only `?perf` readout of `view.performanceInfo` and fps (no effect in production builds)
- [ ] 1.2 Record baseline numbers (graphics count, fps, memory) in the change notes

## 2. Route graphics

- [x] 2.1 Regroup live segments into visited, current and upcoming graphics in `paintSegments`, updating only on boundary changes
- [x] 2.2 Show only the shown night's graphics; build the other night lazily or in idle time
- [x] 2.3 Replace the sleigh symbol only when the heading changes by 5 degrees or more
- [x] 2.4 Unit tests: graphic count stays bounded, boundary regrouping matches `segmentStatusAt`, no update within a segment, heading threshold

## 3. 3D environment and tiles

- [x] 3.1 Leave `qualityProfile` unset and tie shadows and snow cover to the active basemap in `applyBasemap`
- [x] 3.2 Confirm OSM tiles use 20 levels and no level-20 requests appear
- [x] 3.3 Choose the route elevation mode per basemap so routes are visible over the mesh

## 4. Verify and document

- [ ] 4.1 Re-measure and compare against the baseline in all three basemaps
- [ ] 4.2 Browser check: routes, stops, sleigh and night switching in 2D and 3D
- [ ] 4.3 Run `npm run lint`, `typecheck`, `test:run` and `test:e2e`; format changed files
- [ ] 4.4 Update README and `.github/copilot-instructions.md` (route graphics, environment, `?perf`)
