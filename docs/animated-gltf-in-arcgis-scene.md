# Animated glTF in an ArcGIS SceneView (Three.js RenderNode)

Reference from the Santa spike (`src/components/TrackerScene/santaNode.ts`, branch `feature/animated-santa-spike`).
ArcGIS Maps SDK for JavaScript 5.1.x, Three.js, Vite. Reuse this in another project.

## Why not a normal ArcGIS 3D symbol?

An `ObjectSymbol3DLayer` / `glTF` `WebStyleSymbol` loads a glTF as a **static** mesh. The SDK cannot play animation
clips or skinned (bone) animation. So the model is drawn by **Three.js inside the SceneView's own WebGL context**,
using the SDK's experimental `RenderNode` API. Three owns the animation (`AnimationMixer`); the SDK owns the camera
and the frame.

## Pipeline

1. **Prepare the model.** Inspect it (e.g. gltf.report / Blender): mesh count, bones, clip names and lengths.
   Optimize with `gltf-transform` (meshopt geometry + webp textures): 50 MB source became about 2.75 MB. Keep
   originals and the optimized `.glb` out of git if the license forbids redistribution (the repo here is public).
2. **Lazy-load Three** (`await import('three')`, `GLTFLoader`, `MeshoptDecoder`) only when the feature is on.
3. **Create a `RenderNode` subclass** that consumes and produces `opaque-color`. Its `render(inputs)` is called each
   frame; it must return the input framebuffer and call `node.requestRender()` so the animation keeps drawing.
4. **Share the SDK's GL context:** `new THREE.WebGLRenderer({ canvas: gl.canvas, context: gl })` with
   `autoClear = false`.
5. **Each frame:** update the mixer, place the model, copy the SDK camera into a Three camera, render Santa into his
   **own offscreen render target**, then composite a fullscreen quad into the SDK framebuffer.

```ts
const Node = RenderNode.createSubclass({
  consumes: { required: ['opaque-color'] },
  produces: 'opaque-color',
  render(inputs) {
    return draw(this, inputs);
  }
});
new Node({ view });
```

## Placing the model on the globe

- `renderCoordinateTransformAt(view, [lon, lat, z], SpatialReference.WGS84, new Array(16))` gives a local
  east-north-up matrix (`enu`) in render coordinates. Use its axes for orientation (heading) and the up vector.
- glTF is Y-up, ArcGIS local space is Z-up: rotate X by 90 degrees. Check which way the model faces (here +Z, so a
  180 degree heading offset).
- Normalize size: measure the bounding box, scale to 1 unit tall, then multiply by the real height in meters.
- Put the feet on the origin: after the first mixer update, offset by `-box.min.y` and the horizontal center.
- Camera: `camera.projectionMatrix = node.camera.projectionMatrix`, view matrix from `node.camera.viewMatrix`.
  Use `node.bindRenderTarget()` before reading the bound framebuffer.

## Hard-won gotchas

| Symptom                                            | Cause                                                                                                   | Fix                                                                                                                                                                                                 |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing visible, Three draws over the whole page   | Three renders to the canvas by default, not the SDK FBO                                                 | `node.bindRenderTarget()`, capture `gl.getParameter(gl.FRAMEBUFFER_BINDING)`, then give a Three `WebGLRenderTarget` that framebuffer via `renderer.properties.get(target).__webglFramebuffer = fbo` |
| State corruption between SDK and Three             | Both change GL state                                                                                    | `renderer.resetState()` before Three draws, `node.resetWebGLState()` after                                                                                                                          |
| Santa offset or squashed when the view has padding | `camera.viewport` excludes padding                                                                      | Use the full drawing buffer (`gl.drawingBufferWidth/Height`) for viewport and offscreen size                                                                                                        |
| Santa sliced in half by terrain                    | Drawing straight into the SDK framebuffer depth-tests against terrain                                   | Render him to his own offscreen target (own depth, transparent clear, MSAA `samples: 4`), then composite                                                                                            |
| Mesh "shatters" into shards                        | float32 bone matrices lose precision about 6 million meters from the globe center                       | Keep the model matrix at the origin and put the translation in the camera view matrix (`view * T(enu translation)`)                                                                                 |
| Depth precision / z-fighting                       | SDK near/far span the whole globe                                                                       | Overwrite projection entries `[10]` and `[14]` with near/far fit around the model (about 4 body heights each way)                                                                                   |
| Dark at night                                      | SDK sun drives the scene                                                                                | Use fixed Three lights (strong ambient plus a directional light)                                                                                                                                    |
| Santa disappears when shadows are off              | The SDK skips custom render nodes when its direct-shadow pass is off                                    | Keep shadows enabled (`environment.lighting.directShadowsEnabled = true`) while the node is active                                                                                                  |
| Floats above or sinks below the ground             | `view.groundView.elevationSampler` returns coarse or "no data" (about 3.4e37) values while tiles stream | Use `view.map.ground.queryElevation(point)`, poll about every 500 ms, validate `isFinite` and `abs(z) < 9000`, and don't draw until known                                                           |
| Photorealistic (Google) mesh missing               | Env flag not set locally                                                                                | `VITE_GOOGLE_TILES_ENABLED=true` plus the tiles API key                                                                                                                                             |

## Animation routine

- Use clips at their natural length; scaling them looked wrong. Build a loop such as
  `walk_forward, wave_hello, walk_forward, thumbs_up, ...`.
- On each clip end: `next.reset().play().crossFadeFrom(prev, 0.25, false)`.
- Using a walking clip as the base (instead of idle) reads best when the character is moving along a route.
- Position and heading come from a smoothed (interpolated) position source so the model doesn't hop on updates.

## What did not work (so you don't repeat it)

- **Static glTF symbol:** no animation.
- **Rendering Three straight into the SDK framebuffer:** terrain depth slices the model.
- **`composite-color` stage instead of `opaque-color`:** no change; the SDK reports the input as composite-color
  anyway.
- **Occlusion by compositing against the SDK depth (first attempt):** reading the SDK depth texture from the bound
  framebuffer and sampling it in the composite shader. Sampling the SDK depth while drawing into the same
  framebuffer is a GL feedback loop, and the second-framebuffer workaround left him invisible. Superseded by the
  working approach below.

## Occlusion by trees and buildings (works)

`input.getTexture(gl.DEPTH_STENCIL_ATTACHMENT)` on the `opaque-color` input is a real single-sample depth texture
the size of the drawing buffer (`_glName` is its WebGL handle). Santa's materials (`onBeforeCompile`) sample it with
`texelFetch` while Three draws him into its own offscreen target, so the texture is never attached to the
framebuffer being written and there is no feedback loop. A fragment is dropped when its linear depth is more than
about 0.4 m (plus 0.2% of the distance) behind the SDK's at the same pixel.

- Both depths are linearized from the projection: the SDK's near/far come from the unrefitted projection
  (`near = m14 / (m10 - 1)`, `far = m14 / (m10 + 1)`), his from the refitted near/far.
- Three gets the SDK texture through a stand-in `Texture` whose `__webglTexture` and `__webglInit` are set from the
  handle each frame (version 0, so Three only binds it).
- Off by default (solid Santa): with the test on he ghosted even in open streets, because the mesh sits at or above his feet. `?depth=ghost` shows occluded fragments as a pale-blue screen-door ghost, `?depth=hide` drops them entirely, `?depth=show` is a diagnostic (see `debug.md`) (read per
  frame, so `history.replaceState` flips it live).
- Perspective views only; the test is skipped for any other projection.
- Limits: the Google mesh trees are blobby, so he can be clipped by foliage outlines; tune the bias constants in
  `santaNode.ts` if feet get cut on steep ground.
- Ideas not tried: a custom twin without vegetation, or hiding him with a stencil/mask layer.

## Dev tips

- Test headless with the chrome-devtools MCP: open `?demo=live&speed=1`, switch to 3D, toggle Follow Santa,
  wait about 30 s for tiles, then screenshot. Watch the console for `GL_INVALID_OPERATION`.
- `?clip=<name>` pins one animation; `?speed=N` speeds up the demo route; a Pause toggle freezes him for inspection.
- Ignore known harmless warnings (calcite deprecations, `texImage3D FLIP_Y`).
