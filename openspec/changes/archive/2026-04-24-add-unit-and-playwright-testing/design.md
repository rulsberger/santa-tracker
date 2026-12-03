## Context

The app is a React 19 + TypeScript + Vite project using ArcGIS Maps SDK web components (`@arcgis/map-components`) and Calcite Design System web components (`@esri/calcite-components`). State is managed by MobX singleton stores. There are no existing tests. Web components (`<arcgis-scene>`, `<calcite-shell>`, etc.) are custom elements that require a real browser — they do not render in a Node.js/jsdom environment without mocking.

## Goals / Non-Goals

**Goals:**
- Integrate Vitest as the unit test runner (shares Vite config, TypeScript-native)
- Integrate @testing-library/react for component unit tests
- Enforce 100% line/branch/function/statement coverage on `src/` via V8
- Add Playwright for E2E browser tests against the running dev server
- Provide npm scripts developers can run locally and in CI

**Non-Goals:**
- Visual regression testing
- Load/performance testing
- Testing ArcGIS SDK internals (only test our code's interaction with it)
- 100% E2E coverage of every ArcGIS widget behavior

## Decisions

### Decision 1: Vitest over Jest
Vitest reuses the existing `vite.config.js` and shares its module resolution/transform pipeline. No separate Babel config is needed for TypeScript or JSX. Vitest also supports in-source testing and is significantly faster for Vite projects. Config lives in a separate `vitest.config.ts` (not embedded in `vite.config.js`) to keep concerns separated.
- **Alternative considered**: Jest + ts-jest — requires separate config, slower cold start, doesn't share Vite's module alias/transform setup.

### Decision 2: `happy-dom` over `jsdom`
`happy-dom` is faster than `jsdom` and handles modern web APIs more completely. The reference repo (`geoxc-flood-chat-ai-components`) uses `happy-dom` for the same ArcGIS/Calcite stack.
- **Alternative considered**: `jsdom` — slower, less complete browser API support.

### Decision 3: Mock web components with `vi.mock()` per-import
Each Calcite/ArcGIS component import (e.g. `@esri/calcite-components/dist/components/calcite-shell`) is mocked with `vi.mock(..., () => ({}))`. CSS imports are mocked the same way. Browser globals (matchMedia, IntersectionObserver, ResizeObserver) are stubbed in the setup file. This follows the established pattern in the reference repo and avoids fragile `customElements.define` stubs.
- **Alternative considered**: Global `customElements.define` stubs — brittle, must enumerate every element property.

### Decision 4: Tests live in `tests/` directory, not co-located in `src/`
Following the reference repo structure: `tests/setup/`, `tests/unit/` (mirroring `src/`), and `tests/e2e/`. This keeps test infrastructure separate from source and makes it easy to exclude from `tsconfig.json`.

### Decision 5: V8 coverage at 80% threshold (enforced, raises over time)
Starting at 100% is impractical for this codebase — ArcGIS SDK event handler callbacks passed as JSX props require heavy mock infrastructure to fully exercise all branches. An 80% floor is realistic day-one, catchable by CI, and can be raised incrementally. `src/main.tsx` and `src/vite-env.d.ts` are excluded (entry point and env types — not meaningful to test).

### Decision 6: Husky + lint-staged for pre-commit enforcement
Following the reference repo: Husky runs `lint-staged` on pre-commit. Lint-staged runs `prettier --write`, `eslint --fix`, and `vitest related --run` on staged `.ts`/`.tsx` files. This ensures tests pass before any commit lands.

### Decision 7: Playwright targets the Vite dev server
Playwright tests run `npm run dev` via `webServer` config and hit `http://localhost:3000`. `reuseExistingServer: !process.env.CI` allows reuse locally but forces a fresh server in CI. Timeout is 120s to account for ArcGIS SDK initialization. Retries are set to 2 in CI; screenshots and video are captured on failure.

### Decision 9: Test gate added to existing deploy workflows
The reference repo deploys to dev/prod without running tests in CI — a gap where a bypassed pre-commit commit (`git commit --no-verify`) could reach `main` untested. We add a `npm run test:run` step to the existing `deploy-push-to-dev.yml` and `deploy-on-tag-to-prod.yml` workflows, before the build step. Tests must pass before any deploy proceeds.

## Risks / Trade-offs

- **`vi.mock()` stubs must be exhaustive per file** — every component import needs its own mock or the test will try to register the real web component in happy-dom → Mitigation: Centralize CSS mocks in `tests/setup/vitest-setup.ts`; add per-file `vi.mock()` calls in each test.
- **100% coverage on ArcGIS event handlers is difficult** (handlers are callbacks passed as JSX props) → Mitigation: Simulate the event directly on the rendered element using `fireEvent` / `userEvent`, or extract handler logic into a testable helper.
- **Playwright test stability against live ArcGIS services** → Mitigation: Mock `IdentityManager.checkSignInStatus` to avoid auth redirect; use `page.route()` to intercept ArcGIS tile/feature service calls.
- **CI time increases** → Mitigation: Unit tests run on every push (<30s); Playwright tests are gated to PRs.

## Migration Plan

1. Install devDependencies (no runtime dependency changes)
2. Update `vite.config.js` with `test` block
3. Add `playwright.config.ts`
4. Add `src/test/setup.ts` with web component mocks
5. Write tests file-by-file, confirming coverage climbs to 100%
6. Add/update GitHub Actions workflow to run tests in CI
7. No rollback needed — tests are purely additive
