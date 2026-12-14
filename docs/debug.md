# Debugging Santa's placement and occlusion (3D scene)

Status: open. Santa sometimes walks below the street on hills and on Buena Vista. The SDK-depth occlusion code
(`?depth=…`, `?probe`) was removed from the app for now (it lives in commit ddaefd3); the notes below stay for review.
Baked ground heights did not fix the burial, and neither did `LIFT_M` of +1 or -1 m.

## Reference points (problem spots)

Mesh height is read with `view.toMap` (depth buffer) minus `map.ground.queryElevation` (terrain). Mesh readings are
noisy (about ±1 m on open street, +5 to +15 m on nearby trees), so they were taken from a high top-down camera.

| Name                    | lon, lat               | Mesh minus terrain | Reported problem    |
| ----------------------- | ---------------------- | ------------------ | ------------------- |
| Buena Vista (Wednesday) | -122.5151, 47.2353     | about -1.0 m       | under ground        |
| Buena Vista (Thursday)  | -122.5150, 47.2230     | about ±1.2 m       | under ground        |
| Street near Buena Vista | -122.514085, 47.238263 | about -1.2 m       | under ground, hills |
| Alameda                 | -122.515908, 47.240725 | about -1.3 m       | under ground        |

Across both nights the street mesh sits a median of about -1.1 m below the terrain (75% of samples within -1.5 to
-0.5 m). A fixed mesh-versus-terrain offset therefore does not explain burial. Standing still at each point above
with `?at=` he is at the right height, so the error appears while he moves (terrain query lag on slopes).

## Debug URLs

Use `&speed=1` for pinned tests: Santa disappears when the demo replay ends (the default speed is 12).

| Purpose                                                                                                         | URL (after `http://localhost:3200/`)          |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Live replay, real time                                                                                          | `?demo=live&speed=1`                          |
| Replay the real Dec 13 test-drive fixes (North End), one a minute                                               | `?demo=live&real`                             |
| Live replay, faster                                                                                             | `?demo=live&speed=4`                          |
| Freeze Santa on the route                                                                                       | `?demo=live&pause`                            |
| Pin Santa at Buena Vista                                                                                        | `?demo=live&speed=1&at=-122.5151,47.2353`     |
| Pin at Buena Vista (Thursday)                                                                                   | `?demo=live&speed=1&at=-122.5150,47.2230`     |
| Pin at the -122.514085 spot                                                                                     | `?demo=live&speed=1&at=-122.514085,47.238263` |
| Pin at Alameda                                                                                                  | `?demo=live&speed=1&at=-122.515908,47.240725` |
| Live feed test drive: first fix anywhere on the route (needs VITE_TRACK_LAYER_URL and live in public/live.json) | ?startzone=any                                |
| Log every fix and the tracker state to the console and `window.__trackerLog`                                    | ?debuglog                                     |
| Occlusion off (solid, default)                                                                                  | add `&depth=off`                              |
| Occlusion ghost                                                                                                 | add `&depth=ghost`                            |
| Occlusion hide                                                                                                  | add `&depth=hide`                             |
| Occlusion diagnostic colors                                                                                     | add `&depth=show`                             |
| Experimental ground probe                                                                                       | add `&probe` (overshoots; off by default)     |
| Pin one gesture                                                                                                 | add `&clip=<name>`                            |
| Performance readout                                                                                             | add `&perf`                                   |

Vite on Windows sometimes serves a stale
module after an edit; touch the file's `LastWriteTime` and re-check the served source.

## Occlusion findings

- With the default test, he ghosts (or is fully magenta in `show`) even on an open street with nothing in front of him.
- `?depth=show` colors: before the latest change yellow meant the scene was 0.5 to 0.9 times his depth. Hiding every
  graphics layer did not change that, so the SDK's own overlay graphics (route lines, label stem) are not the cause.
- Flipping the depth texture vertically (green channel in `show`) gave the same result, so the pixel position is not
  the problem. The depth scale or near/far reconstruction is the main suspect: the SDK near/far are derived from its
  projection matrix before the refit, in `santaNode.ts`.
- `?depth=ghost` with a 2 m bias does not hide him behind trees (reported).

## Things tried

- Ground polled every 150 ms with a glide: performance worse, not kept.
- GPU depth probe nudging a ground offset: overshot ("far off the ground"), now opt-in as `?probe`.
- Baked terrain heights (`src/data/routes/<night>.ground.ts`, every 5 m of chainage, from `tools/bake-ground/bake.js`)
  and interpolated by chainage each frame (`Route.groundAt`, `smoothedGround` in `stores/glide.ts`). This removes
  the query lag; it bakes terrain, not mesh, because the pinned heights already looked right. Needs checking on the
  four problem spots while he moves.
- SDK depth is not simple perspective depth, and a plain logarithmic decode did not fit either (raw z about 0.49 at
  his head and 0.45 at his feet). Encoding still unknown.

## Open questions

- The real encoding of the SDK depth texture (why the ratio reads nearer or farther than him on open ground).
- Whether burial is (no longer polling lag, since baked heights match the live queries), mesh versus terrain mismatch locally, or the model's foot origin.
