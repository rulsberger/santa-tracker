## Why

The 3D scene marks Santa with a plain cone. A purchased, animated Santa glTF (walking, waving, laughing) makes the live
tracker far more delightful, but the ArcGIS SDK cannot play glTF animation clips, so the model needs its own renderer.

## What Changes

- In live mode the 3D scene draws an animated, 15 ft tall Santa at the sleigh position instead of the cone, walking
  along the route and cycling through wave, thumbs-up and laugh clips.
- If the model file is missing or fails to load, the cone stays (the model is a licensed, git-ignored asset).
- The follow camera sits closer when Santa is shown.
- 3D lighting is midday, direct shadows are always on in live mode, and the flat OSM basemap is offered only when
  there is no API key.
- A **Pause Santa** toggle freezes the sleigh position (Santa, the 2D marker and the follow camera), and `?speed=N`
  sets the demo replay multiplier.
- Known limitation: Santa is drawn on top of trees or buildings in front of him.

## Capabilities

### New Capabilities
- `animated-santa-3d`: the animated Santa model in the 3D scene, its fallback, pause control and replay speed.

### Modified Capabilities

## Impact

- New dependency: `three` (lazy-loaded) and `@types/three`.
- Code: `TrackerScene/santaNode.ts`, `follow.ts`, `environment.ts`, `basemaps.ts`, `TrackerMap/layers.ts`,
  `stores/state.ts`, `stores/glide.ts`, `demo/demo.ts`, new `PauseToggle` component.
- Assets: `public/models/santa.glb` and `data/santa-source/` are git-ignored (licensed).
- Docs: `README.md`, `.github/copilot-instructions.md`, `docs/animated-gltf-in-arcgis-scene.md`.
