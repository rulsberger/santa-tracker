## 1. Model and renderer

- [x] 1.1 Optimize the glTF (meshopt + webp) into `public/models/santa.glb`; git-ignore it and the source
- [x] 1.2 Add `three` and draw Santa through an ArcGIS `RenderNode` with an offscreen target and composite
- [x] 1.3 Place him on queried ground height, heading along the route, 15 ft tall, lit independently of the SDK sun
- [x] 1.4 Run the parade routine with cross-fades at natural clip lengths

## 2. Behavior and controls

- [x] 2.1 Show Santa in live mode and fall back to the cone when the model fails to load
- [x] 2.2 Closer follow camera when Santa is shown
- [x] 2.3 Midday lighting, always-on shadows in live mode, flat basemap only without an API key
- [x] 2.4 Pause Santa toggle and `?speed=N` replay multiplier

## 3. Verification and docs

- [x] 3.1 Typecheck, lint and unit tests pass
- [x] 3.2 Update `README.md`, `.github/copilot-instructions.md` and the reference guide in `docs/`
- [x] 3.3 Unit test that pausing freezes the smoothed sleigh position
- [x] 3.4 Add Santa and Pause Santa to the README Features section
- [x] 3.5 Deployed builds: the glb is supplied at build time by placing it in `public/models/santa.glb`; without it the cone is used (documented in the README)
