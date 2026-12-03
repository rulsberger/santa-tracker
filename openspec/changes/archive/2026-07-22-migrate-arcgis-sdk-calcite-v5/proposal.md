## Why

The project currently pins `@arcgis/map-components` to `^4.33.14` and `@esri/calcite-components` to `^3.2.1`. Esri has since published stable 5.x lines for both packages (latest stable: `@arcgis/map-components@5.1.13` and `@esri/calcite-components@5.1.2`), which bring the current ArcGIS Maps SDK for JavaScript and current Calcite Design System. Staying on 4.x/3.x means missing SDK features, bug fixes, and Calcite's new semantic color tokens and component refinements, and risks growing migration debt the longer the upgrade is deferred.

## What Changes

- Bump `@arcgis/map-components` from `^4.33.14` to the latest stable `^5.1.13`.
- Bump `@esri/calcite-components` from `^3.2.1` to the latest stable `^5.1.2`.
- **BREAKING**: Calcite v5 replaces the `background`/`foreground` color token scheme with new `surface` tokens; any custom theme overrides in `src/main.css` referencing old tokens must be updated.
- **BREAKING**: Calcite v5 redesigns the `calcite-action` default appearance (transparent by default) and selection/highlight styling used by `ToolPanel`'s action bar; visual output must be re-verified.
- **BREAKING**: Calcite v5 updates grouping components (e.g., item groups) and dialog defaults (`fullscreenDisabled`); audit any affected components for behavior changes.
- Verify `<arcgis-map>` / `<arcgis-scene>` component attributes (e.g., `item-id`) and events used in `MapView` and `SceneView` remain compatible with `@arcgis/map-components` 5.x, updating usages as needed per the 5.x programming patterns.
- Update the `calcite.css` import path and any local asset copy paths (`postbuild` script) if the package's dist asset layout changed between major versions.
- Re-run and update unit/e2e tests and visual expectations affected by Calcite's v5 styling changes.
- No application capability is added or removed; this is a dependency/version migration with associated compatibility fixes.

## Capabilities

### New Capabilities
- `sdk-dependencies`: Defines the required minimum major/minor versions of `@arcgis/map-components` and `@esri/calcite-components` the project must use, so future upgrades/downgrades can be validated against an explicit, testable requirement.

### Modified Capabilities
(none — this change updates dependency versions and adapts existing implementation to preserve current behavior; no other spec-level requirement changes are expected. If verification uncovers a requirement-level behavior change, a delta spec will be added at that time.)

## Impact

- `package.json` / `package-lock.json`: dependency version bumps for `@arcgis/map-components` and `@esri/calcite-components`.
- `src/components/MapView/index.tsx`, `src/components/SceneView/index.tsx`: verify `<arcgis-map>`/`<arcgis-scene>` component imports, attributes, and event handlers against 5.x API.
- `src/components/ToolPanel/*`, and any component using `calcite-action`, `calcite-dialog`, group/list components: verify visual and behavioral compatibility with Calcite v5.
- `src/main.css`: update any custom Calcite color token overrides (`background`/`foreground` → `surface` tokens).
- `index.html`: verify the ArcGIS Maps SDK theme `<link>` href(s) still resolve for 5.x.
- `package.json` `postbuild` script (`cpx` copy of `@esri/calcite-components/dist/calcite/assets`): verify path still valid.
- `tests/unit/**`, `tests/e2e/**`: update any assertions tied to Calcite v3-era markup/classes.
