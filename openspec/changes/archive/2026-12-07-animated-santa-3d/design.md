## Context

See proposal.md. The SDK (ArcGIS Maps SDK for JavaScript 5.1.x) draws glTF as static meshes. Full findings and a
reusable how-to live in `docs/animated-gltf-in-arcgis-scene.md`.

## Goals / Non-Goals

**Goals:**
- Animated Santa in the live 3D scene without hurting the 2D map or schedule mode.
- Graceful fallback when the licensed model is absent.

**Non-Goals:**
- Occlusion by trees and buildings (attempted, abandoned; see Risks).
- Shipping the licensed model in the public repo.

## Decisions

- **Three.js inside an ArcGIS `RenderNode`** (experimental API) over a separate overlay canvas or a static symbol. It
  shares the SceneView's camera and GL context, so Santa stays registered to the globe; a static symbol cannot
  animate, and an overlay canvas cannot follow the globe projection.
- **Offscreen render target, then composite** into the SDK framebuffer. Drawing straight into it lets SDK terrain
  depth slice the model.
- **Translation in the view matrix, model at the origin**, because float32 bone matrices tear a 4.6 m skinned mesh
  apart millions of meters from the globe center. Near/far are re-fit around Santa.
- **Ground height from `map.ground.queryElevation`**, polled, not the view's elevation sampler, which returns wrong
  values while tiles stream.
- **Shadows always on in live mode**, because the SDK skips custom render nodes when its shadow pass is off.
- **Gating by live mode with a load-failure fallback**, replacing the `?santa` spike flag. The glb is git-ignored,
  so a deployment without it keeps the cone.
- **Natural clip lengths** with `walk_forward` as the base clip; scaled clips looked wrong.

## Risks / Trade-offs

- Santa draws over foreground trees/roofs (no scene depth test) → accepted; a depth-aware composite failed (GL
  feedback loop, then he vanished). A vegetation-free twin or OSM buildings avoid the issue.
- Experimental `RenderNode` API may change in an SDK upgrade → isolated in one file and documented.
- The model is absent from CI/public builds → fallback to the cone; the asset must be added at deploy time.
- Always-on shadows cost frame time on weaker devices → live mode only.
