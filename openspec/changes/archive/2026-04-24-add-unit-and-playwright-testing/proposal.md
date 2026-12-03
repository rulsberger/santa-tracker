## Why

The codebase currently has no automated testing. Adding a unit test framework (Vitest) and Playwright end-to-end tests establishes a safety net for future development and enforces 80% minimum code coverage on all source files.

## What Changes

- Add **Vitest** as the unit test runner (co-located with Vite, no extra config overhead)
- Add **@testing-library/react** for React component tests
- Add **Playwright** for browser-based integration tests of the live ArcGIS map app
- Add a **coverage reporter** (V8) with enforced 80% threshold on `src/` (floor to raise over time)
- Add npm scripts: `test`, `test:run`, `test:coverage`, `test:e2e`
- Add a **test gate to existing deploy workflows** — unit tests must pass before any deploy to dev or prod

## Capabilities

### New Capabilities

- `unit-testing`: Vitest + @testing-library/react test suite covering all components, stores, and utilities with 80% minimum code coverage enforcement
- `e2e-testing`: Playwright integration tests that launch the built app and exercise map initialization, authentication UI, dark mode toggle, tool panel navigation, and URL hash sync

### Modified Capabilities

<!-- none -->

## Impact

- **Dependencies**: `vitest`, `@vitest/coverage-istanbul`, `@testing-library/react`, `@testing-library/jest-dom`, `happy-dom`, `@playwright/test` added as devDependencies
- **Config**: `vite.config.js` gains a `test` block; `playwright.config.ts` added at root
- **Scripts**: `package.json` updated with test scripts
- **CI**: Existing GitHub Actions workflows updated or new test workflow added
- **ArcGIS / Calcite web components**: Must be mocked in the jsdom environment — web components do not render in Node.js
