## Why

The app currently uses a single flat `src/config.ts` with hardcoded values for all environments. Development and production targets require different portal URLs, web scene/map IDs, and OAuth client IDs. The test frameworks (Vitest unit tests and Playwright E2E) also need their own config variant that avoids real credentials and bypasses auth — without co-mingling test values into dev or prod files.

## What Changes

- **NEW** `src/types/AppConfig.ts` — defines the `AppConfig` interface used across all environment configs
- **NEW** `src/config.dev.ts` — development configuration values
- **NEW** `src/config.prod.ts` — production configuration values
- **NEW** `src/config.test.ts` — test configuration values (loaded when `MODE=test`)
- **MODIFIED** `src/config.ts` — becomes an async environment loader (matching the `geoxc-dangermond-preserve` pattern) that dynamically imports the correct config based on `import.meta.env.MODE`
- **MODIFIED** `src/stores/authentication.ts`, `src/components/Navigation/`, `src/components/SceneView/`, `src/components/MapView/` — updated to consume the async config
- **MODIFIED** `src/main.tsx` — awaits config before rendering
- **MODIFIED** `tests/unit/config.test.ts` — updated to test the new async loader and per-env exports

## Capabilities

### New Capabilities
- `env-config-split`: Split application configuration into per-environment files (`dev`, `prod`, `test`) with a typed async loader in `config.ts` that selects the correct file at runtime based on Vite's `MODE`.

### Modified Capabilities
- `unit-testing`: Config unit tests must be updated to reflect the new async module structure.
- `e2e-testing`: Playwright's test-mode server (`--mode test`) will now load `config.test.ts` automatically; no additional wiring needed beyond the new file.

## Impact

- `src/config.ts` — **BREAKING**: changes from named synchronous exports to an `AppConfigPromise` default export; all import sites must be updated
- `src/stores/authentication.ts` — must await config before initialising `IdentityManager`
- `src/components/Navigation/index.tsx` — must await config before reading title/description
- `src/components/SceneView/index.tsx`, `src/components/MapView/index.tsx` — must await config before passing `item-id`
- `src/main.tsx` — top-level await or promise chain before `ReactDOM.createRoot`
- `tests/unit/config.test.ts` — updated assertions for async shape
- No new npm dependencies required
