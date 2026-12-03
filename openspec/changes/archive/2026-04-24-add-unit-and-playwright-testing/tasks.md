## 1. Install Dependencies

- [x] 1.1 Install Vitest, @vitest/coverage-v8, @testing-library/react, @testing-library/jest-dom, @testing-library/user-event, and happy-dom as devDependencies
- [x] 1.2 Install husky and lint-staged as devDependencies; add `"prepare": "husky"` to package.json scripts
- [x] 1.3 Install prettier as a devDependency (for lint-staged formatting step)
- [x] 1.4 Install @playwright/test as a devDependency and run `npx playwright install` to download browsers

## 2. Package.json Scripts and Lint-staged Config

- [x] 2.1 Add scripts to `package.json`: `"test": "vitest"`, `"test:run": "vitest run"`, `"test:ui": "vitest --ui"`, `"test:coverage": "vitest --coverage"`, `"test:e2e": "playwright test"`, `"test:e2e:headed": "playwright test --headed"`, `"test:e2e:debug": "playwright test --debug"`, `"typecheck": "tsc --noEmit"`, `"lint": "eslint ."`, `"format": "prettier --write ."`
- [x] 2.2 Add `lint-staged` config to `package.json`: for `*.{ts,tsx}` run `["prettier --write", "eslint --fix", "vitest related --run"]`

## 3. Pre-commit Hooks (Husky)

- [x] 3.1 Run `npx husky init` to create `.husky/` directory
- [x] 3.2 Set `.husky/pre-commit` content to `npx lint-staged`

## 4. Vitest Configuration

- [x] 4.1 Create `vitest.config.ts` at project root: set `environment: 'happy-dom'`, `globals: true`, `setupFiles: ['./tests/setup/vitest-setup.ts']`, `include: ['tests/unit/**/*.test.{ts,tsx}']`, `server.deps.inline: ['@arcgis/core', '@esri/calcite-components']`
- [x] 4.2 Add coverage block to `vitest.config.ts`: provider `v8`, reporters `['text', 'json', 'html']`, `include: ['src/**/*.{ts,tsx}']`, `exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/main.tsx', 'src/vite-env.d.ts']`, thresholds at **80%** for lines/branches/functions/statements

## 5. Test Setup and Directory Structure

- [x] 5.1 Create `tests/setup/vitest-setup.ts`: import `@testing-library/jest-dom/vitest`, call `cleanup()` in `afterEach`, mock `window.matchMedia`, stub `global.IntersectionObserver`, stub `global.ResizeObserver`, mock `@esri/calcite-components/dist/calcite/calcite.css` with `vi.mock`
- [x] 5.2 Create directory structure: `tests/unit/components/`, `tests/unit/stores/`, `tests/unit/utils/`, `tests/e2e/`

## 6. TypeScript and ESLint Config Updates

- [x] 6.1 Update `tsconfig.json` to exclude test files: add `"**/*.test.ts"`, `"**/*.test.tsx"`, `"**/*.spec.ts"`, `"tests/**/*"` to the `exclude` array; add `"skipLibCheck": true`
- [x] 6.2 Update `eslint.config.js` to add a relaxed ruleset for test files: disable `@typescript-eslint/no-explicit-any` and `@typescript-eslint/no-unused-vars` for `**/*.test.{ts,tsx}` and `**/*.spec.{ts,tsx}`

## 7. Playwright Configuration

- [x] 7.1 Create `playwright.config.ts` at project root: `testDir: './tests/e2e'`, `fullyParallel: true`, `forbidOnly: !!process.env.CI`, `retries: process.env.CI ? 2 : 0`, `workers: process.env.CI ? 1 : undefined`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, `trace: 'on-first-retry'`
- [x] 7.2 Add `webServer` to `playwright.config.ts`: `command: 'npm run dev'`, `url: 'http://localhost:3000'`, `reuseExistingServer: !process.env.CI`, `timeout: 120 * 1000`; add chromium project

## 8. Unit Tests — Stores

- [x] 8.1 Write `tests/unit/stores/state.test.ts`: mock `@arcgis/core` modules, cover initial state, `setViewLoaded`, `setError` with values, `setError` clearing to null; reset state in `beforeEach`
- [x] 8.2 Write `tests/unit/stores/authentication.test.ts`: `vi.mock` `@arcgis/core/portal/Portal`, `@arcgis/core/identity/OAuthInfo`, `@arcgis/core/identity/IdentityManager`; cover `setUserInfo` with full values, `setUserInfo` with null resetting defaults, `signIn` calls `IdentityManager.getCredential`, `signOut` calls `IdentityManager.destroyCredentials`

## 9. Unit Tests — Utilities

- [x] 9.1 Write `tests/unit/utils/index.test.ts`: cover `fadeIn` (opacity starts at 0, visible set to true), `roundNumber`, `formatNumber`, `formatDate`
- [x] 9.2 Write `tests/unit/utils/URLHashParams.test.ts`: cover `setMapCenterToHashParams` writes correct hash, `getMapCenterFromHashParams` parses hash, `getMapCenterFromHashParams` returns null when absent; reset `window.location.hash` in `beforeEach`

## 10. Unit Tests — Components

- [x] 10.1 Write `tests/unit/components/ErrorAlert.test.tsx`: `vi.mock` the calcite-alert import and state store; cover renders alert when error set (with correct slot content), renders null when error is null
- [x] 10.2 Write `tests/unit/components/DarkModeSwitch.test.tsx`: `vi.mock` calcite-label and calcite-switch imports; cover renders, toggling on sets `calcite-mode-dark` on body, toggling off sets `calcite-mode-light`, ArcGIS SDK theme link href is swapped; reset body classes and add theme link element in `beforeEach`
- [x] 10.3 Write `tests/unit/components/Identity.test.tsx`: `vi.mock` calcite component imports and auth store; cover sign-in button visible when signed out, clicking sign-in calls `auth.signIn`, user widget visible when signed in, popover toggles on user click, sign-out button calls `auth.signOut`
- [x] 10.4 Write `tests/unit/components/ToolPanel.test.tsx`: `vi.mock` all calcite component imports; cover four actions render, clicking Styles shows Styles panel, clicking active action sets `collapsed` attribute, default and custom slot prop
- [x] 10.5 Write `tests/unit/components/Navigation.test.tsx`: `vi.mock` calcite component imports and child component imports (DarkModeSwitch, Identity); cover renders `calcite-navigation`, logo has correct heading and description from config
- [x] 10.6 Write `tests/unit/components/SceneView.test.tsx`: `vi.mock` arcgis-scene and arcgis widget imports, state store, and URLHashParams utils; cover renders `arcgis-scene` with correct `item-id`, firing `arcgisViewReadyChange` calls `state.setViewLoaded`, applies hash center when present, writes hash on stationary event
- [x] 10.7 Write `tests/unit/components/MapView.test.tsx`: same pattern as SceneView but for `arcgis-map`
- [x] 10.8 Write `tests/unit/components/App.test.tsx`: `vi.mock` all child components (SceneView, Navigation, ToolPanel, Identity, ErrorAlert) and calcite-shell import; cover renders without crash and `calcite-shell` is present

## 11. Unit Tests — Config

- [x] 11.1 Write `tests/unit/config.test.ts`: cover `mapConfig` has expected keys (`web-map-id`, `basemap`, `center`, `zoom`), `portalUrl` is a non-empty string, `applicationId` is a non-empty string, `applicationTitle` and `applicationDescription` are strings

## 12. Coverage Gap Resolution

- [x] 12.1 Run `npm run test:coverage` and review the HTML report in `coverage/`; identify any uncovered lines or branches
- [x] 12.2 Add or update tests to close all gaps until `npm run test:coverage` exits 0 with all thresholds met

## 13. Playwright E2E Tests

- [x] 13.1 Write `tests/e2e/app.spec.ts`: page title contains "ArcGIS", `calcite-shell` and `arcgis-scene` present in DOM, `arcgis-scene` has correct `item-id`; use `page.waitForTimeout(2000)` in `beforeEach` to allow ArcGIS SDK to initialize
- [x] 13.2 Write `tests/e2e/navigation.spec.ts`: `calcite-navigation-logo` has correct `heading` attribute, dark mode `calcite-switch` is present
- [x] 13.3 Write `tests/e2e/dark-mode.spec.ts`: clicking switch adds `calcite-mode-dark` to body; clicking again adds `calcite-mode-light`
- [x] 13.4 Write `tests/e2e/tool-panel.spec.ts`: Layers panel visible by default, clicking Styles action shows Styles panel, clicking active action sets `collapsed` on `calcite-shell-panel#shell-panel-end`
- [x] 13.5 Write `tests/e2e/identity.spec.ts`: "Sign in" button visible for unauthenticated session (ArcGIS auth fails silently on localhost)
- [x] 13.6 Write `tests/e2e/url-hash.spec.ts`: loading with `#mapCenter=-75.5,40.6,12` results in `arcgis-scene` being present; after app stabilizes `window.location.hash` contains `mapCenter`

## 14. CI Integration

- [x] 14.1 Add a `npm run test:run` step to `.github/workflows/deploy-push-to-dev.yml` before the build step (after `npm install`, before `npm run build`); tests must pass for the deploy to proceed
- [x] 14.2 Add the same `npm run test:run` step to `.github/workflows/deploy-on-tag-to-prod.yml`
- [x] 14.3 Add Playwright install + run to both deploy workflows as an optional step after unit tests: `npx playwright install --with-deps chromium && npm run test:e2e`; upload `playwright-report/` as artifact on failure
