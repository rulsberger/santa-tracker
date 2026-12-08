## 1. Shared builders

- [x] 1.1 Extract graphic builders from `TrackerMap` into `layers.ts` (pure, unit-tested)
- [x] 1.2 Add `viewMode` to app state, persisted in `localStorage`

## 2. Scene

- [x] 2.1 `TrackerScene` with `arcgis-scene`, flat ground, OSM basemap, no credentials
- [x] 2.2 Draw boundary, routes, labels with callouts, stops, selection highlight
- [x] 2.3 Sleigh as `ObjectSymbol3DLayer` (cone placeholder), heading from route direction, smoothed
- [x] 2.4 Camera fit for Fircrest and per night; camera hand-off between 2D and 3D
- [x] 2.5 Code-split the scene; WebGL 2 check; phone rendering settings

## 3. UI

- [x] 3.1 2D | 3D toggle control, styled like the night switcher
- [x] 3.2 Unit and e2e tests: toggle, state preserved across switch, no credential requests
- [x] 3.3 Stretch: Follow Santa camera, glTF model swap when the asset arrives
- [x] 3.4 Dropped: the animated Santa model replaced the bobbing idea
- [x] 3.5 Terrain and 3D buildings with an API key (shipped in later changes)

## 4. Docs

- [x] 4.1 Update (`SPEC.md` has no 3D section and was left alone) and `.github/copilot-instructions.md`
