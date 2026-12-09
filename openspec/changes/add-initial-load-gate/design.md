## Context

Today `revealWhenReady` (`TrackerMap/reveal.ts`) adds `.view-ready` once `view.ready && !view.updating`, with a 1.8 s backstop. The initial `goTo` (fit extent, 3D tilt) runs separately, and `santaNode.ts` loads Three.js and `santa.glb` asynchronously. `state.viewLoaded` exists but is unused. `StageLoading` is a pill used only for 2D/3D switches. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One readiness signal that gates the first reveal.
- Reuse MobX conventions and the existing reveal CSS; the loader is custom (a Calcite spinner was dropped).

**Non-Goals:**
- Changing the 2D/3D layer cross-fade (only the loading indicator changes).
- Preloading assets earlier or changing Santa loading itself.

## Decisions

- **Readiness store** (`src/stores/readiness.ts`, singleton): observable `viewDrawn` (drawn, idle and camera settled), `santaPending`, `timedOut` and a latched `revealed`. The first tracker snapshot is read from the tracker store. Action setters per flag. Computed `ready` depends on `liveMode`: base = `viewDrawn`; live adds the tracker snapshot and `!santaPending`; `timedOut` or `revealed` forces `ready`. Alternative: extend `state.viewLoaded`, rejected as it mixes global app state with one-off gating.
- **Settled camera:** the view components wait for the initial `goTo` (animate false) and then `!view.updating`, bounded to 3 s overall (a 3D scene can keep tile or terrain layers updating, or `goTo` pending, indefinitely), then set `viewDrawn`. Alternative: `updating` alone, rejected since it fires before the camera moves and may never settle in 3D.
- **Hidden until ready:** views mount under the overlay. `.view-ready` is added only when the store is `ready` for the first load, so the existing fade remains the reveal. Switch reveals keep the current per-view path.
- **Santa:** `santaNode.ts` sets `santaPending` while the model loads and clears it on success, failure (cone fallback) or disposal. Live 2D does not wait on it.
- **Overlay:** `StageGate` is a progress bar with a reindeer team and sleigh. `progress` and `message` are computed in the readiness store from `viewReady`, `viewDrawn` and the live tracker snapshot, and eased by CSS transforms (`.fill` scaleX, `.runner` translateX) so the motion survives a busy main thread; a JS timer proved unreliable while 3D rendered. It replaces the `StageLoading` pill: `App` re-mounts it per switch (keyed by a counter) so the bar restarts, and opens it on `VIEW_REVEALED`. `rotate` cycles extra lines every 3.5 s during 3D loads.
- **3D settle:** `view.updating` never idles in 3D, so `whenSceneSettled` checks per layer view: the elevation layer view exists and is idle, then the Google mesh layer view exists and stays idle for 1 s. Live mode also waits for `!santaPending` on switches.
- **2D settle:** `reportSettled` marks the map element drawn (`data-drawn` and an event) so a switch reveal waits for the real draw instead of a short guess.
- **One reveal per view:** `show` is guarded by `.view-ready` so stale settle promises cannot re-dispatch `VIEW_REVEALED`.
- **Empty basemap under the mesh:** the Google mesh is opaque, so the OSM tiles beneath only cost requests; `createBasemaps` uses an empty `Basemap` for 'photorealistic' and falls back to OSM if the mesh load fails. World terrain stays for Santa's ground sampling.
- **Timeouts:** first load 10 s (2D) or 20 s (3D, from mount); switches 15 s (2D) or 20 s (3D).

## Risks / Trade-offs

- A view that never reports drawn delays the app by the cap → the timeout guarantees a reveal.
- The Google mesh can stay busy past the 3D cap (notably on software rendering), so the scene may still sharpen slightly; the alternatives are a longer cap or a short fade-in of the mesh.
- Longer perceived first paint for non-live users → the loader makes the wait explicit and removes the redraw.
- Hidden views must still render to load tiles → keep them mounted with opacity 0, not `display: none`.
