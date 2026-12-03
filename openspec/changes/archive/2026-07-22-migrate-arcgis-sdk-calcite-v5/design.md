## Context

The app is built on Vite + React 19, using `@arcgis/map-components` (`^4.33.14`) and `@esri/calcite-components` (`^3.2.1`) as native web components (per project convention — no React wrappers). Only two components render the map surface: `SceneView` (`<arcgis-scene>`, currently mounted in `App`) and `MapView` (`<arcgis-map>`, currently unused but kept for 2D switch-over). Calcite components are used throughout the shell (`calcite-shell`, `calcite-navigation`, `calcite-action-bar`, `calcite-panel`, `calcite-alert`, `calcite-switch`, etc.). Dark/light theming is done by toggling `calcite-mode-dark`/`calcite-mode-light` classes and swapping the ArcGIS theme `<link>` href in `index.html`. Calcite CSS is imported directly (`@esri/calcite-components/dist/calcite/calcite.css`) and static assets are copied into `dist/assets` via a `postbuild` script using `cpx`.

Because the template already uses the web-components architecture (not legacy widgets), the ArcGIS SDK side of this migration is a version bump within the same architectural model rather than a paradigm shift. The Calcite side is a two-major-version jump (3.x → 5.x) and carries real visual/token breaking changes.

## Goals / Non-Goals

**Goals:**
- Upgrade `@arcgis/map-components` to the latest stable `5.1.13` and `@esri/calcite-components` to the latest stable `5.1.2`.
- Preserve all existing application behavior and visual design intent (dark/light mode, action bar, panels, alerts, identity widget, map/scene rendering).
- Identify and fix any compile-time, runtime, or visual regressions introduced by the two package upgrades.
- Keep the existing web-components-only architecture (no introduction of React wrapper packages).

**Non-Goals:**
- Adopting new ArcGIS SDK 5.x features/components beyond what's needed to preserve current behavior (e.g., no new widgets, no `<arcgis-search>`, etc.).
- Restyling the app beyond what's required to accommodate Calcite v5's token/appearance defaults.
- Switching the rendered view from `SceneView` to `MapView`.
- Introducing a new theming system; token renames are mapped 1:1 to their v5 equivalents.

## Decisions

1. **Bump both packages directly to latest stable (skip intermediate majors).** Both `@arcgis/map-components` and `@esri/calcite-components` publish coordinated releases; installing the latest stable of each avoids repeatedly re-testing intermediate versions. Alternative considered: incrementally stepping through each major (3→4→5 for Calcite) — rejected as slower with no additional safety, since neither package's registry provides meaningfully different LTS guarantees per major.

2. **Adopt Calcite's new `surface` token names directly rather than shimming old `background`/`foreground` tokens.** `src/main.css` only overrides a small, known set of CSS variables; a direct rename keeps the stylesheet aligned with upstream docs and avoids carrying a permanent compatibility shim. Alternative considered: defining legacy token aliases in `main.css` — rejected as unnecessary long-term maintenance burden for a template project.

3. **Treat `calcite-action`/`calcite-action-bar` (used by `ToolPanel`) as the highest-risk visual surface and verify manually + via existing component tests.** v5 changes default appearance (transparent) and selected-state styling. Existing unit tests assert `activePanel` state and DOM presence of `calcite-action` elements rather than visual appearance, so they should remain valid; a manual visual check in the dev server is added as a task to catch anything tests don't cover.

4. **Keep `<arcgis-scene>`/`<arcgis-map>` usage (attributes `item-id`, event listeners for view-ready) unless 5.x's programming-patterns guide indicates a rename.** No renames are known for these two components' basic attributes at this time; the task list includes an explicit verification step against the installed package's type definitions (`node_modules/@arcgis/map-components/dist/types/...`) rather than assuming compatibility.

5. **No spec/requirement changes.** This is a dependency-version and compatibility-fix change; existing capabilities (`unit-testing`, `e2e-testing`) keep their current requirements. If verification uncovers a genuine behavior change users would observe, a follow-up delta spec will be proposed separately rather than bundled here.

## Risks / Trade-offs

- [Calcite v5 color token rename breaks custom dark/light theme overrides in `src/main.css`] → Grep all `--calcite-` custom property overrides before upgrading, cross-reference against the v5 token migration table, and update names before running the app.
- [`calcite-action` default appearance/selection redesign changes `ToolPanel`'s look silently] → Manually verify `ToolPanel` in both light and dark mode in the dev server after upgrade; adjust any hardcoded appearance/selected props if needed.
- [`@arcgis/map-components` 5.x changes attribute/event contracts for `<arcgis-scene>`/`<arcgis-map>`] → Check the installed package's TypeScript types and JSDoc for `item-id`, `arcgisViewReadyChange` (or renamed equivalent) before relying on existing code; update `SceneView`/`MapView` components accordingly.
- [`postbuild` asset copy path (`node_modules/@esri/calcite-components/dist/calcite/assets/**/*`) no longer exists or moved in v5] → Verify the path after `npm install`; update the `cpx` glob in `package.json` if the dist layout changed.
- [Test/coverage regressions from any of the above] → Run `npm run test:run`, `npm run test:coverage`, `npx eslint .`, `npm run build`, and `npm run test:e2e` after the bump and fix any failures before considering the migration complete.

## Migration Plan

1. Update `package.json` versions and run `npm install`; review `package-lock.json` diff for unexpected transitive changes.
2. Fix compile/type errors surfaced by `npx tsc --noEmit` / `npm run build`.
3. Update `src/main.css` Calcite color token overrides to v5 `surface` tokens.
4. Manually verify `SceneView`, `ToolPanel`, `Navigation`, `Identity`, `ErrorAlert`, `DarkModeSwitch` in the dev server (light + dark mode).
5. Update/verify the `postbuild` asset copy path.
6. Run and fix `npx eslint .`, `npm run test:run`, `npm run test:coverage`, and `npm run test:e2e`.
7. Rollback strategy: revert the two version bumps in `package.json` (and any accompanying token/attribute fixes) via `git revert`, since this change touches only dependency versions and isolated compatibility fixes — no data migrations are involved.

## Open Questions

- Are there any downstream consumers of this template pinned to Calcite v3 class names or tokens that would need a migration note in the README/CHANGELOG?
- Does the 5.x `@arcgis/map-components` package require a minimum TypeScript or Vite version not currently met by this project's toolchain?
