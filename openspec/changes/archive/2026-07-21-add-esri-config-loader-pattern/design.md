## Context

The app is a React 19 + Vite project using ArcGIS Maps SDK and Calcite web components. It currently has a single `src/config.ts` that hard-codes all environment values (portal URL, web scene/map ID, OAuth client ID, titles) as named synchronous exports. This means there is no mechanism to run with different portal endpoints, different web scene/map IDs, or no credentials in test environments.

The `geoxc-dangermond-preserve` repo established a proven pattern: `config.ts` is a thin async loader that `import()`s the right per-environment config file based on `import.meta.env.MODE`. We are adopting that same pattern here, extending it with a `test` mode entry for Vitest and Playwright.

Current consumers of `config.ts` import synchronously at module scope: `authentication.ts`, `Navigation`, `SceneView`, `MapView`. These must be migrated to async. The Playwright webServer already uses `--mode test`; Vitest has no `MODE` override by default (defaults to `test`), so both test frameworks will load `config.test.ts` automatically once it exists.

## Goals / Non-Goals

**Goals:**
- Adopt the dangermond async config loader pattern exactly
- Add `config.dev.ts`, `config.prod.ts`, and `config.test.ts` with an `AppConfig` interface
- Keep the same logical config fields (`mapConfig`, `portalUrl`, `applicationId`, `applicationTitle`, `applicationDescription`) shaped as an `AppConfig` object
- Update all consumers to resolve `AppConfigPromise` before use
- Update unit tests for the new async shape

**Non-Goals:**
- Changing the set of config fields or adding new fields beyond what exists today
- Switching to `.env.*` files for config (would lose type safety and structured map config)
- Adding runtime config reloading or remote config fetching

## Decisions

### 1. Async loader via dynamic import (matches dangermond exactly)

`src/config.ts` exports a single `AppConfigPromise: Promise<AppConfig>` computed at module load time using `import.meta.env.MODE`. Consumers `await` it in their initialization path.

**Alternative considered**: Vite path aliases (`resolve.alias`) to swap the config file at build time. Rejected because it requires changes to `vite.config.js` for every new environment, and the dynamic import approach is self-contained and already proven in dangermond.

**Alternative considered**: `.env.*` files with `VITE_*` vars. Rejected because `mapConfig` is a structured object — not a flat string — and reconstructing it from individual env vars is fragile and loses type safety.

### 2. Single `AppConfig` interface for all fields

Rather than dangermond's `AppConfigType` (which is tailored to its specific app), we define an `AppConfig` interface in `src/types/AppConfig.ts` that captures the template's fields:

```ts
export interface AppConfig {
  mapConfig: {
    'web-map-id': string;
    basemap: string;
    center: { lon: number; lat: number };
    popupDisabled: boolean;
    rotation: number;
    scale: number;
    zoom: number;
  };
  portalUrl: string;
  applicationTitle: string;
  applicationDescription: string;
  applicationId: string;
}
```

Each per-environment file (`config.dev.ts`, `config.prod.ts`, `config.test.ts`) exports `export const appConfig: AppConfig = { ... }`.

### 3. Top-level await in `main.tsx`

`main.tsx` awaits `AppConfigPromise` and passes the resolved config down to any component or store that needs it at startup. This avoids threading `Promise` through every component prop and keeps the async boundary at the app entry point.

**Alternative considered**: Each consumer individually awaits the promise. Rejected because it creates multiple async chains that are harder to test and could cause race conditions.

### 4. Test config (`config.test.ts`) uses safe placeholder values

`config.test.ts` uses a known-valid (but non-sensitive) web scene ID and a public portal URL so E2E tests can actually load a scene, while unit tests just need the shape to be correct. `applicationId` can be a short placeholder since `VITE_SKIP_AUTH=true` prevents OAuth from running.

## Risks / Trade-offs

- **Breaking change in `config.ts` exports** → All import sites updated as part of this change; no external consumers.
- **Dynamic imports are tree-shaken differently** → Vite bundles only the imported config file per build mode; this is intentional and reduces bundle size.
- **Unit tests that stub config values** → Tests that mock `../../src/config` must be updated to mock `AppConfigPromise` as a resolved promise. Documented in the spec.

## Migration Plan

1. Add `src/types/AppConfig.ts`
2. Add `src/config.dev.ts`, `src/config.prod.ts`, `src/config.test.ts`
3. Replace `src/config.ts` with the async loader
4. Update `src/main.tsx` to await config before render
5. Update `src/stores/authentication.ts` to await config
6. Update component imports in `Navigation`, `SceneView`, `MapView`
7. Update `tests/unit/config.test.ts`

Rollback: `src/config.ts` is fully self-contained; reverting a single file restores the old behavior.

## Open Questions

- None — dangermond's pattern is the reference implementation; decisions are locked.
