## MODIFIED Requirements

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

## ADDED Requirements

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
