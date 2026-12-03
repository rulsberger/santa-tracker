## ADDED Requirements

### Requirement: Vitest is configured as the unit test runner
The project SHALL use Vitest as its unit test runner, configured via `vitest.config.ts`, using the `happy-dom` environment and a global setup file at `tests/setup/vitest-setup.ts`.

#### Scenario: Unit tests execute via npm script
- **WHEN** a developer runs `npm run test:run`
- **THEN** Vitest discovers and runs all `*.test.ts` / `*.test.tsx` files under `tests/unit/`

#### Scenario: Tests run in happy-dom environment
- **WHEN** a test file imports a React component
- **THEN** the component renders in a happy-dom environment without errors

---

### Requirement: ArcGIS and Calcite web components are mocked per-import
The test setup SHALL use `vi.mock()` per import to stub ArcGIS map components and Calcite CSS imports. Browser APIs (`matchMedia`, `IntersectionObserver`, `ResizeObserver`) SHALL be stubbed in the global setup file.

#### Scenario: Components render without custom-element errors
- **WHEN** a test renders a component that uses `<calcite-shell>` or `<arcgis-scene>`
- **THEN** no "unknown custom element" console errors are produced

---

### Requirement: All MobX stores achieve high unit test coverage
Each store class (`State`, `AppAuthentication`) SHALL have unit tests covering every observable, action, and public method.

#### Scenario: State store setViewLoaded
- **WHEN** `state.setViewLoaded()` is called
- **THEN** `state.viewLoaded` becomes `true`

#### Scenario: State store setError with values
- **WHEN** `state.setError({ name: 'Err', message: 'msg' })` is called
- **THEN** `state.error` equals `{ name: 'Err', message: 'msg' }`

#### Scenario: State store setError clears error
- **WHEN** `state.setError({ name: null, message: null })` is called
- **THEN** `state.error` is `null`

#### Scenario: AppAuthentication setUserInfo with values
- **WHEN** `auth.setUserInfo({ signedIn: true, userName: 'u', fullName: 'f', email: 'e', thumbnailUrl: 't' })` is called
- **THEN** `auth.userInfo` reflects those values

#### Scenario: AppAuthentication setUserInfo with null resets
- **WHEN** `auth.setUserInfo(null)` is called
- **THEN** `auth.userInfo.signedIn` is `false` and all string fields are `null`

---

### Requirement: All utility functions achieve high unit test coverage
Every exported function in `src/utils/index.ts` and `src/utils/URLHashParams.ts` SHALL have tests covering all branches.

#### Scenario: fadeIn sets opacity to 0 and visible to true
- **WHEN** `fadeIn(layer)` is called with a layer with `visible: false`
- **THEN** `layer.opacity` is `0` and `layer.visible` is `true`

#### Scenario: roundNumber rounds correctly
- **WHEN** `roundNumber(3.14159, 2)` is called
- **THEN** the result is `3.14`

#### Scenario: formatNumber formats with commas
- **WHEN** `formatNumber(1000000)` is called
- **THEN** the result is `"1,000,000"`

#### Scenario: formatDate returns locale date string
- **WHEN** `formatDate(0)` is called
- **THEN** a non-empty date string is returned

#### Scenario: setMapCenterToHashParams writes hash
- **WHEN** `setMapCenterToHashParams({ lon: -118.0, lat: 34.0 }, 10)` is called
- **THEN** `window.location.hash` contains `mapCenter=-118%2C34%2C10` (or equivalent encoding)

#### Scenario: getMapCenterFromHashParams reads hash
- **WHEN** `window.location.hash` is `#mapCenter=-118,34,10`
- **THEN** `getMapCenterFromHashParams()` returns `{ center: { lon: -118, lat: 34 }, zoom: 10 }`

#### Scenario: getMapCenterFromHashParams returns null when absent
- **WHEN** the URL hash does not contain a `mapCenter` key
- **THEN** `getMapCenterFromHashParams()` returns `null`

---

### Requirement: All React components achieve high unit test coverage
Every component in `src/components/` SHALL have render tests and interaction tests covering all code branches. Components that consume `AppConfigPromise` SHALL mock the promise as an immediately-resolved value in tests using `vi.mock('../../src/config', () => ({ AppConfigPromise: Promise.resolve({ ... }) }))`.

#### Scenario: App renders without crash
- **WHEN** `<App />` is rendered with `AppConfigPromise` mocked to resolve with valid test config
- **THEN** the root element is present in the DOM

#### Scenario: ErrorAlert renders alert when error is set
- **WHEN** `state.error` has `name` and `message`
- **THEN** `<ErrorAlert />` renders a `calcite-alert` element with the correct title and message slots

#### Scenario: ErrorAlert renders nothing when no error
- **WHEN** `state.error` is `null`
- **THEN** `<ErrorAlert />` renders `null`

#### Scenario: DarkModeSwitch toggles dark mode class
- **WHEN** the `calcite-switch` fires a `calciteSwitchChange` event with `checked: true`
- **THEN** `document.body` has the `calcite-mode-dark` class

#### Scenario: DarkModeSwitch toggles light mode class
- **WHEN** the `calcite-switch` fires a `calciteSwitchChange` event with `checked: false`
- **THEN** `document.body` has the `calcite-mode-light` class

#### Scenario: Identity renders Sign In button when signed out
- **WHEN** `auth.userInfo.signedIn` is `false`
- **THEN** a "Sign in" button is rendered

#### Scenario: Identity renders user widget when signed in
- **WHEN** `auth.userInfo.signedIn` is `true`
- **THEN** a `calcite-navigation-user` element is rendered

#### Scenario: Identity sign in calls auth.signIn
- **WHEN** the "Sign in" button is clicked
- **THEN** `auth.signIn()` is called

#### Scenario: Identity sign out calls auth.signOut
- **WHEN** the user is signed in and the "Sign out" button is clicked
- **THEN** `auth.signOut()` is called

#### Scenario: ToolPanel renders action bar with four actions
- **WHEN** `<ToolPanel />` is rendered
- **THEN** four `calcite-action` elements are present

#### Scenario: ToolPanel switches active panel on action click
- **WHEN** the "Styles" action is clicked
- **THEN** the Styles panel is shown and the Layers panel is hidden

#### Scenario: ToolPanel collapses when active panel clicked again
- **WHEN** the currently active action is clicked
- **THEN** `activePanel` becomes `null` and the shell panel has `collapsed` set

#### Scenario: Navigation renders application title
- **WHEN** `<Navigation />` is rendered with `AppConfigPromise` mocked to resolve with valid test config
- **THEN** a `calcite-navigation-logo` with the correct `heading` is present

#### Scenario: SceneView registers view ready handler
- **WHEN** `<SceneView />` is rendered with `AppConfigPromise` mocked to resolve with valid test config
- **THEN** an `arcgis-scene` element with the correct `item-id` is present

#### Scenario: MapView registers view ready handler
- **WHEN** `<MapView />` is rendered with `AppConfigPromise` mocked to resolve with valid test config
- **THEN** an `arcgis-map` element with the correct `item-id` is present

---

### Requirement: Config unit tests validate the async loader and per-env exports
`tests/unit/config.test.ts` SHALL test the `AppConfigPromise` export and directly import each per-environment config file to assert field shapes and types.

#### Scenario: AppConfigPromise resolves to an object with required fields
- **WHEN** `await AppConfigPromise` is called in a Vitest test (MODE defaults to `test`)
- **THEN** the resolved value has `portalUrl`, `applicationId`, `applicationTitle`, `applicationDescription`, and `mapConfig` as the expected types

#### Scenario: mapConfig has required sub-fields
- **WHEN** `await AppConfigPromise` resolves
- **THEN** `mapConfig['web-map-id']` is a string, `mapConfig.center.lon` and `mapConfig.center.lat` are numbers, and `mapConfig.zoom` is a number

#### Scenario: Dev config exports a valid appConfig
- **WHEN** `config.dev.ts` is imported directly
- **THEN** `appConfig.portalUrl` is a non-empty string and `appConfig.applicationId` is a non-empty string

#### Scenario: Prod config exports a valid appConfig
- **WHEN** `config.prod.ts` is imported directly
- **THEN** `appConfig.portalUrl` is a non-empty string and `appConfig.applicationId` is a non-empty string

#### Scenario: Test config exports a valid appConfig
- **WHEN** `config.test.ts` is imported directly
- **THEN** `appConfig.portalUrl` is a non-empty string and `appConfig.applicationId` is a string (may be a placeholder)

---

### Requirement: Coverage threshold is enforced at 90% (85% branches)
The Vitest coverage config SHALL set `lines`, `functions`, and `statements` thresholds to **90%** and `branches` to **85%** for `src/`. This threshold balances coverage with the practicality of testing ArcGIS SDK event handlers and callbacks that cannot be meaningfully exercised in a jsdom/happy-dom environment.

#### Scenario: Build fails on insufficient coverage
- **WHEN** `npm run test:coverage` is run and aggregate coverage drops below these thresholds
- **THEN** the process exits with a non-zero code
