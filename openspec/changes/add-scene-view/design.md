## Context

`TrackerMap` renders a 2D `arcgis-map` with an OSM `WebTileLayer`, a boundary polygon, route polylines, labels, stops and a sleigh point. Anonymous viewers must not trigger metered services, so no basemap or elevation needing an API key.

## Decisions

### 1. Separate view components, shared builders
Extract the graphic builders (boundary, routes, labels, stops, sleigh, selection highlight) from `TrackerMap` into `src/components/TrackerMap/layers.ts` as pure functions that return Graphics. `TrackerMap` (2D) and a new `TrackerScene` (3D, `arcgis-scene`) both call them. A thin `MapView` wrapper picks one based on `viewMode`. Only the active view is mounted; the inactive one is destroyed.

Why not one component with a `viewType` switch: the 2D and 3D elements, symbols and padding rules differ enough that a single component would be full of branches.

### 2. Keep only one view alive
Mounting both would double GPU memory and tile traffic on phones. On toggle, the old view is destroyed (as today) and the new one is created, then restored to the same camera: center and scale in 2D map to center and a height in 3D (and back). Selected stop and active night live in app state, so they survive the switch.

### 3. Scene without credentials
- `Map` with `ground: { layers: [] }` (flat, no World Elevation service) and the OSM `WebTileLayer` as the basemap, draped on the flat ground.
- `viewingMode: 'global'`, camera tilt about 55 degrees. Local scene is not needed at city scale.
- Flat ground means no hills (Fircrest is mostly flat). Upgrade path if the user later wants terrain or 3D buildings: add an API key limited to the demo domain and a World Elevation layer. This is a separate decision because it makes viewer traffic credit-consuming.

### 4. Sleigh as 3D object
Use a `GraphicsLayer` with a `PointSymbol3D` containing an `ObjectSymbol3DLayer`. Placeholder: `resource: { primitive: 'cone' }`, berry colored, about 12 m tall, tilted so the tip points along the heading. Later: `resource: { href: <glTF url> }`, bundled under `public/models/`, with no change to the rest of the code. Heading comes from the snapped route direction (not instantaneous GPS heading), smoothed to avoid spinning when stopped.

Keep the symbol factory in `layers.ts` (`sleighSymbol(mode)`), so the model swap is a one-line change.

### 5. Lines, labels and stops in 3D
- Routes: `LineSymbol3D` with a path (tube) or a flat stroke draped on the ground. Draped stroke is the default (cheaper, matches 2D).
- Labels: `LabelSymbol3D` with callout lines so the dates float above the route and no longer overlap it.
- Stops: `PointSymbol3D` with icon or small cylinders; selected stop is gold.
- Boundary: draped dashed outline.

### 5b. Camera behavior
- Overview (Fircrest): fit the boundary, tilt 45 degrees.
- Single night: fit that route.
- Follow mode (optional): camera trails Santa. Off by default; a small "Follow Santa" toggle only in 3D. Marked as a stretch task.

### 6. Toggle placement and look
A small two-segment control "2D | 3D" on the map, top left under the zoom (phones) so it does not collide with the bottom sheet or the three-way night switcher. Uses the same pill styling as the night switcher. The choice is remembered in `localStorage` (`santa.viewMode`), default 2D.

### 7. Performance and phones
- 3D is opt-in; the scene's SDK chunk is code-split (`React.lazy` plus dynamic import) so 2D users do not download it.
- Cap the pixel ratio and disable atmosphere, shadows and lighting extras on phones (`environment` light settings off) to protect battery.
- If WebGL 2 is not available, hide the toggle.

## Risks

- 3D bundle size on cell data: mitigate with code splitting.
- View switch rebuilds are visible: restore camera and show the same selection so it feels continuous.
- The SDK scene view reprojects WGS84 data to Web Mercator for display: keep all geometry as WGS84 lon/lat, same as now.

## Decisions confirmed by the owner

- Flat ground for now; terrain and 3D buildings are added later as a separate change (needs a restricted API key).
- The sleigh does not need animation; bobbing or rotation is nice to have.
- 2D is the default on every device, so people first see the routes by date.

## Open questions

1. Should Follow Santa be in the first cut or later? (Assumed later, as a stretch task.)
