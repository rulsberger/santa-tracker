## 1. Types and Config Files

- [x] 1.1 Create `src/types/AppConfig.ts` — define the `AppConfig` interface with `mapConfig`, `portalUrl`, `applicationTitle`, `applicationDescription`, and `applicationId` fields
- [x] 1.2 Create `src/config.dev.ts` — export `appConfig: AppConfig` with development portal URL, web scene/map ID, and OAuth app ID
- [x] 1.3 Create `src/config.prod.ts` — export `appConfig: AppConfig` with production portal URL, web scene/map ID, and OAuth app ID
- [x] 1.4 Create `src/config.test.ts` — export `appConfig: AppConfig` with safe test values (public portal, placeholder applicationId) used by Vitest and Playwright

## 2. Config Loader

- [x] 2.1 Replace `src/config.ts` with the async loader — export `AppConfigPromise: Promise<AppConfig>` that dynamically imports `config.dev`, `config.prod`, or `config.test` based on `import.meta.env.MODE`

## 3. Consumer Updates

- [x] 3.1 Update `src/main.tsx` — await `AppConfigPromise` before calling `ReactDOM.createRoot` so config is loaded before the app entry renders
- [x] 3.2 Update `src/stores/authentication.ts` — replace direct named imports with `await AppConfigPromise` to get `portalUrl` and `applicationId`
- [x] 3.3 Update `src/components/Navigation/index.tsx` — resolve `AppConfigPromise` to obtain `applicationTitle` and `applicationDescription`
- [x] 3.4 Update `src/components/SceneView/index.tsx` — resolve `AppConfigPromise` to obtain `mapConfig` for `item-id`
- [x] 3.5 Update `src/components/MapView/index.tsx` — resolve `AppConfigPromise` to obtain `mapConfig` for `item-id`

## 4. Test Updates

- [x] 4.1 Update `tests/unit/config.test.ts` — rewrite assertions to test `AppConfigPromise` (async, resolves to `AppConfig` shape) and directly import each per-env config file to assert field types
- [x] 4.2 Audit other unit tests in `tests/unit/` that mock or import `src/config` — update mocks to use `vi.mock('../../src/config', () => ({ AppConfigPromise: Promise.resolve({...}) }))`

## 5. Verification

- [x] 5.1 Run `npm run test:run` — all unit tests pass
- [x] 5.2 Run `npm run build` — production build completes without TypeScript errors
- [x] 5.3 Run `npm run dev` and verify the app loads using dev config (check console log "Running in development mode")
- [x] 5.4 Run `npm run test:e2e` — Playwright tests pass with test config loaded
