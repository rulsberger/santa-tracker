## Purpose
Defines the Node.js runtime version supported by this project for development, CI, and deployment, so the toolchain stays on a maintained LTS release.

## ADDED Requirements

### Requirement: Node 24 is the baseline runtime
The project SHALL declare Node.js 24 as its minimum runtime in `package.json` `engines` and in `.nvmrc`, and all GitHub Actions workflows SHALL use Node 24.

#### Scenario: Workflows use Node 24
- **WHEN** any workflow under `.github/workflows` sets up Node
- **THEN** it resolves to Node 24

#### Scenario: Engines enforce minimum
- **WHEN** a developer installs on Node older than 24 with engine-strict enabled
- **THEN** the package manager reports an unsupported engine

### Requirement: Asset copy does not depend on unmaintained tooling
The `postbuild` step SHALL copy Calcite assets to `dist/assets` using Node's built-in `fs.cpSync`, and `cpx` SHALL NOT be a project dependency.

#### Scenario: Postbuild copies assets
- **WHEN** `npm run build` completes on Node 24
- **THEN** every file under `node_modules/@esri/calcite-components/dist/cdn/assets` exists under `dist/assets`

### Requirement: Node 24 upgrade is developed in an isolated branch
The Node 24 upgrade SHALL be implemented on a dedicated Conventional Branch (`chore/issue-51-upgrade-node-24`) and merged via pull request, never committed directly to `main`.

#### Scenario: Work is branched
- **WHEN** implementation of this change begins
- **THEN** all commits land on `chore/issue-51-upgrade-node-24` and reach `main` only through a PR with passing CI

### Requirement: Toolchain verified on Node 24
The upgrade SHALL NOT be considered complete until install, lint, unit tests, production build, and e2e tests all pass on Node 24 with no behavior change in the built app.

#### Scenario: Full verification passes
- **WHEN** `npm ci`, `npx eslint .`, `npm run test:run`, `npm run build`, and `npm run test:e2e` run on Node 24
- **THEN** all succeed and `dist/assets` contains the Calcite assets copied by `postbuild`

#### Scenario: Git hooks work
- **WHEN** a commit and push are made on Node 24
- **THEN** Husky `pre-commit` and `pre-push` hooks run successfully
