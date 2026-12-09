## Context

Today `revealWhenReady` (`TrackerMap/reveal.ts`) adds `.view-ready` once `view.ready && !view.updating`, with a 1.8 s backstop. The initial `goTo` (fit extent, 3D tilt) runs separately, and `santaNode.ts` loads Three.js and `santa.glb` asynchronously. `state.viewLoaded` exists but is unused. `StageLoading` is a pill used only for 2D/3D switches. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One readiness signal that gates the first reveal.
- Reuse `calcite-loader`, MobX conventions, and existing reveal CSS.

**Non-Goals:**
- Changing 2D/3D switch behavior.
- Preloading assets earlier or changing Santa loading itself.

## Decisions

- **Readiness store** (`src/stores/readiness.ts`, singleton): observable `viewDrawn` (drawn, idle and camera settled), `santaPending`, `timedOut` and a latched `revealed`. The first tracker snapshot is read from the tracker store. Action setters per flag. Computed `ready` depends on `liveMode`: base = `viewDrawn`; live adds the tracker snapshot and `!santaPending`; `timedOut` or `revealed` forces `ready`. Alternative: extend `state.viewLoaded`, rejected as it mixes global app state with one-off gating.
- **Settled camera:** the view components wait for the initial `goTo` (animate false) and then `!view.updating`, bounded to 3 s overall (a 3D scene can keep tile or terrain layers updating, or `goTo` pending, indefinitely), then set `viewDrawn`. Alternative: `updating` alone, rejected since it fires before the camera moves and may never settle in 3D.
- **Hidden until ready:** views mount under the overlay. `.view-ready` is added only when the store is `ready` for the first load, so the existing fade remains the reveal. Switch reveals keep the current per-view path.
- **Santa:** `santaNode.ts` sets `santaPending` while the model loads and clears it on success, failure (cone fallback) or disposal. Live 2D does not wait on it.
- **Overlay:** a `StageLoading`-style full-stage overlay (`calcite-loader` plus label) rendered by `App` while `!ready`, fading out via CSS; the pill remains for switches.
- **Timeout:** a 10 s timer started on mount sets `timedOut`. It replaces the 1.8 s backstop for the first load only.

## Risks / Trade-offs

- A view that never reports drawn delays the app by 10 s → the timeout guarantees a reveal.
- Longer perceived first paint for non-live users → the loader makes the wait explicit and removes the redraw.
- Hidden views must still render to load tiles → keep them mounted with opacity 0, not `display: none`.
