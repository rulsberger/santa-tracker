## 1. Dependency Upgrade

- [x] 1.1 Update `@arcgis/map-components` to `^5.1.13` and `@esri/calcite-components` to `^5.1.2` in `package.json`
- [x] 1.2 Run `npm install` and review the `package-lock.json` diff for unexpected transitive dependency changes
- [x] 1.3 Confirm `node_modules/@arcgis/map-components/package.json` and `node_modules/@esri/calcite-components/package.json` versions satisfy the ranges declared in `package.json`

## 2. ArcGIS Map Components Compatibility

- [x] 2.1 Check `@arcgis/map-components` 5.x type definitions/docs for `<arcgis-scene>` and `<arcgis-map>` attribute and event changes (e.g. `item-id`, view-ready events) used in `src/components/SceneView/index.tsx` and `src/components/MapView/index.tsx`
- [x] 2.2 Update `SceneView` and `MapView` components for any renamed/changed attributes or events found in 2.1
- [x] 2.3 Verify the ArcGIS Maps SDK theme `<link id="arcgis-maps-sdk-theme">` href(s) in `index.html` still resolve correctly for the new SDK version

## 3. Calcite Design System Compatibility

- [x] 3.1 Grep `src/main.css` (and any other stylesheets) for custom `--calcite-` color token overrides and map old `background`/`foreground` tokens to their v5 `surface` token equivalents
- [x] 3.2 Verify the `calcite.css` import path (`@esri/calcite-components/dist/calcite/calcite.css`) is unchanged in v5; update the import if the dist layout moved
- [x] 3.3 Update the `postbuild` script's `cpx` asset copy glob (`node_modules/@esri/calcite-components/dist/calcite/assets/**/*`) if the v5 package restructured its assets directory
- [x] 3.4 Manually verify `ToolPanel`'s action bar (`calcite-action`/`calcite-action-bar`) appearance and selected-state styling in light and dark mode in the dev server
- [x] 3.5 Manually verify `Navigation`, `Identity`, `ErrorAlert`, and `DarkModeSwitch` components render correctly in light and dark mode in the dev server

## 4. Validation

- [x] 4.1 Run `npx tsc --noEmit` and fix any type errors introduced by the upgrade
- [x] 4.2 Run `npx eslint .` and fix any lint errors introduced by the upgrade
- [x] 4.3 Run `npm run test:run` and fix any failing unit tests
- [x] 4.4 Run `npm run test:coverage` and confirm coverage thresholds are still met
- [x] 4.5 Run `npm run build` and confirm `dist/assets` contains the copied Calcite asset files
- [x] 4.6 Run `npm run test:e2e` and fix any failing end-to-end tests

## 5. Documentation

- [x] 5.1 Update any README or docs referencing the previous `@arcgis/map-components`/`@esri/calcite-components` version numbers
