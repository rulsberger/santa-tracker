## ADDED Requirements

### Requirement: Application config is split into per-environment files
The project SHALL provide three environment-specific config files (`config.dev.ts`, `config.prod.ts`, `config.test.ts`) each exporting an `appConfig` object that satisfies the `AppConfig` interface defined in `src/types/AppConfig.ts`.

#### Scenario: AppConfig interface is satisfied by all env files
- **WHEN** TypeScript compiles the project
- **THEN** `config.dev.ts`, `config.prod.ts`, and `config.test.ts` all type-check without errors against the `AppConfig` interface

#### Scenario: Dev config has non-empty portal URL
- **WHEN** `config.dev.ts` is imported directly
- **THEN** `appConfig.portalUrl` is a non-empty string ending with `/`

#### Scenario: Prod config has non-empty portal URL
- **WHEN** `config.prod.ts` is imported directly
- **THEN** `appConfig.portalUrl` is a non-empty string ending with `/`

#### Scenario: Test config has non-empty portal URL
- **WHEN** `config.test.ts` is imported directly
- **THEN** `appConfig.portalUrl` is a non-empty string ending with `/`

---

### Requirement: config.ts is an async environment loader
`src/config.ts` SHALL export `AppConfigPromise: Promise<AppConfig>` which resolves by dynamically importing `config.dev.ts` when `MODE=development`, `config.prod.ts` when `MODE=production`, and `config.test.ts` for all other modes (including `test`).

#### Scenario: Loader resolves in development mode
- **WHEN** `import.meta.env.MODE` is `development`
- **THEN** `AppConfigPromise` resolves with the dev config values

#### Scenario: Loader resolves in production mode
- **WHEN** `import.meta.env.MODE` is `production`
- **THEN** `AppConfigPromise` resolves with the prod config values

#### Scenario: Loader resolves in test mode
- **WHEN** `import.meta.env.MODE` is `test` (Vitest default) or any unrecognised mode
- **THEN** `AppConfigPromise` resolves with the test config values

---

### Requirement: Config is resolved once before render and accessed via getConfig
`src/main.tsx` SHALL be the single async boundary for application config by awaiting `AppConfigPromise` before calling `ReactDOM.createRoot`. After that initial resolution, config consumers (`Navigation`, `SceneView`, and `MapView`) SHALL access config values synchronously via `getConfig()`. Modules that initialise async services, such as `authentication.ts`, SHALL use the resolved config values exposed by `src/config.ts`.

#### Scenario: App renders after config resolves
- **WHEN** the app loads
- **THEN** `main.tsx` resolves `AppConfigPromise` before mounting the React root

#### Scenario: Synchronous UI consumers read config through getConfig
- **WHEN** `Navigation`, `SceneView`, or `MapView` need app config during render-time setup
- **THEN** they read the already-resolved values synchronously via `getConfig()`

#### Scenario: Authentication store uses resolved config
- **WHEN** `authentication.ts` initialises the identity manager
- **THEN** it uses `portalUrl` and `applicationId` from the resolved config provided by `src/config.ts`
