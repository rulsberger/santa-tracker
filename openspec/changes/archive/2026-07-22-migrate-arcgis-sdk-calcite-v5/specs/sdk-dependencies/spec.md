## ADDED Requirements

### Requirement: ArcGIS Maps SDK and Calcite Design System versions are pinned to stable 5.x releases
The project SHALL depend on `@arcgis/map-components` at version `^5.1.13` or higher within the `5.x` major line, and `@esri/calcite-components` at version `^5.1.2` or higher within the `5.x` major line, as declared in `package.json`. Pre-release tags (`next`, `rc`, `beta`, `alpha`) SHALL NOT be used.

#### Scenario: package.json declares supported ArcGIS map-components version
- **WHEN** `package.json` `dependencies["@arcgis/map-components"]` is inspected
- **THEN** the declared version range resolves only to `5.x` releases at `5.1.13` or higher

#### Scenario: package.json declares supported Calcite Design System version
- **WHEN** `package.json` `dependencies["@esri/calcite-components"]` is inspected
- **THEN** the declared version range resolves only to `5.x` releases at `5.1.2` or higher

#### Scenario: Installed packages match declared ranges
- **WHEN** `npm install` completes and `node_modules/@arcgis/map-components/package.json` and `node_modules/@esri/calcite-components/package.json` are inspected
- **THEN** their `version` fields satisfy the ranges declared in the root `package.json`

### Requirement: Application builds and passes existing test suites on the pinned SDK versions
With `@arcgis/map-components` and `@esri/calcite-components` pinned per the above requirement, the project SHALL still type-check, lint, build, and pass its unit and end-to-end test suites without modification to test intent (only compatibility fixes are permitted).

#### Scenario: Type-check passes
- **WHEN** `npx tsc --noEmit` is run after the dependency upgrade
- **THEN** it completes with no type errors

#### Scenario: Production build succeeds
- **WHEN** `npm run build` is run after the dependency upgrade
- **THEN** the build completes successfully and `dist/assets` contains the Calcite asset files copied by `postbuild`

#### Scenario: Unit tests pass
- **WHEN** `npm run test:run` is run after the dependency upgrade
- **THEN** all existing unit tests pass

#### Scenario: End-to-end tests pass
- **WHEN** `npm run test:e2e` is run after the dependency upgrade
- **THEN** all existing end-to-end tests pass
