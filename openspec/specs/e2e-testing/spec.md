## ADDED Requirements

### Requirement: Playwright is configured for E2E testing
The project SHALL include a `playwright.config.ts` at the root that starts the Vite dev server automatically and runs tests against `http://localhost:3100` (a dedicated port, so e2e never reuses an unrelated dev server on 3000).

#### Scenario: Playwright tests run via npm script
- **WHEN** a developer runs `npm run test:e2e`
- **THEN** Playwright launches a browser, starts the dev server, and executes all `*.spec.ts` files in `tests/e2e/`

#### Scenario: E2E tests run before push via pre-push hook
- **WHEN** a developer runs `git push`
- **THEN** the pre-push hook runs `npm run test:run && npm run test:e2e` and blocks the push if either fails

> **Note:** E2E tests are intentionally excluded from CI deploy pipelines. They require a real browser (Chromium), are environment-sensitive, and are enforced via the pre-push hook instead.

#### Scenario: Dev server starts automatically
- **WHEN** Playwright test suite starts
- **THEN** the Vite dev server is started via `webServer` config and Playwright waits for it to be ready before running tests

---

### Requirement: ArcGIS OAuth is bypassed in E2E test mode
To prevent ArcGIS SDK from redirecting the browser to the OAuth flow during E2E tests, the app SHALL support a `VITE_SKIP_AUTH=true` environment variable. When set, `setupIdentityManager()` is skipped entirely.

#### Scenario: No OAuth redirect in test mode
- **WHEN** the app is started with `VITE_SKIP_AUTH=true` (via `.env.test`)
- **THEN** no redirect to `apl.maps.arcgis.com` occurs and the app renders normally

---

### Requirement: App loads and renders the map shell
The app SHALL render the `calcite-shell` and `arcgis-scene` elements in a browser.

#### Scenario: Page title is set
- **WHEN** the app is loaded in a browser
- **THEN** the page `<title>` contains "ArcGIS"

#### Scenario: calcite-shell is present
- **WHEN** the app is loaded in a browser
- **THEN** a `calcite-shell` element exists in the DOM

#### Scenario: arcgis-scene is present
- **WHEN** the app is loaded in a browser
- **THEN** an `arcgis-scene` element exists in the DOM with the correct `item-id` attribute

---

### Requirement: Navigation bar renders correctly
The navigation bar SHALL display the application title and a dark mode toggle.

#### Scenario: Application title is displayed
- **WHEN** the app is loaded
- **THEN** a `calcite-navigation-logo` element with `heading` matching the configured application title is visible

#### Scenario: Dark mode switch is present
- **WHEN** the app is loaded
- **THEN** a `calcite-switch` element is present in the navigation area

---

### Requirement: Dark mode toggle works in browser
Clicking the dark mode switch SHALL toggle dark/light mode classes on `document.body`.

#### Scenario: Enable dark mode
- **WHEN** the user clicks the dark mode `calcite-switch` to enable it
- **THEN** `document.body` has the class `calcite-mode-dark`

#### Scenario: Disable dark mode
- **WHEN** dark mode is active and the user clicks the switch again
- **THEN** `document.body` has the class `calcite-mode-light`

---

### Requirement: Tool panel opens and switches panels
Clicking action bar items SHALL show the corresponding panel content.

#### Scenario: Tool panel is open by default on Layers
- **WHEN** the app loads
- **THEN** the tool panel is visible and shows the "Layers" panel heading

#### Scenario: Clicking Styles action shows Styles panel
- **WHEN** the user clicks the "Styles" action in the action bar
- **THEN** a panel with heading "Styles" is visible

#### Scenario: Clicking active action collapses panel
- **WHEN** the user clicks the currently active action
- **THEN** the `calcite-shell-panel` has the `collapsed` attribute

---

### Requirement: Authentication UI renders Sign In button when not authenticated
When the user is not signed in to ArcGIS, a sign-in affordance SHALL be visible.

#### Scenario: Sign in button is present for unauthenticated user
- **WHEN** the app loads and ArcGIS `checkSignInStatus` fails (no active session)
- **THEN** a "Sign in" button is visible in the navigation bar

---

### Requirement: URL hash sync persists map center
Navigating the map SHALL update the URL hash; loading with a hash SHALL restore the map position.

#### Scenario: Hash is written after map becomes stationary
- **WHEN** the ArcGIS scene view becomes stationary after panning
- **THEN** `window.location.hash` contains a `mapCenter` parameter with lon, lat, and zoom values

#### Scenario: Hash center is restored on page load
- **WHEN** the page is loaded with `#mapCenter=-75.5,40.6,12` in the URL
- **THEN** the scene view navigates to that center and zoom level
