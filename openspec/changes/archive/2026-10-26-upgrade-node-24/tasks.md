## 1. Baseline (before changes)

- [x] 1.0 Create branch `chore/issue-51-upgrade-node-24` from `main`
- [x] 1.1 Switch local Node to 24 (portable Node 24.22.1 via `npm i node@24` in a temp dir; no version manager installed) and compare against Node 23.11
- [x] 1.2 Review `engines`/peerDependencies of key packages for Node 24 support (no dependency EBADENGINE warnings on install)

## 2. Version bump

- [x] 2.1 Add `.nvmrc` containing `24`
- [x] 2.2 Set `engines.node` to `>=24` in `package.json`
- [x] 2.3 Use `node-version-file: .nvmrc` in `ci.yml`, `deploy-push-to-dev.yml` and `deploy-on-tag-to-prod.yml`; use literal `node-version: 24` in the two manual deploy workflows, which check out an arbitrary ref that may predate `.nvmrc` (rollbacks)
- [x] 2.4 Lockfile refreshed when `cpx` was removed; `npm ci` succeeds on Node 24
- [x] 2.5 Replace `cpx` with `fs.cpSync` in `postbuild` and remove the dependency (done; build verified)

## 3. Verification

- [x] 3.1 Clean `npm ci` succeeds on Node 24
- [x] 3.2 `npx eslint .` and `npx tsc --noEmit` pass (note: ESLint lints a stale `dist/`; delete it first)
- [x] 3.3 `npm run test:run` passes (85 tests)
- [x] 3.4 `npm run build` passes with `NODE_OPTIONS=--max_old_space_size=4096`; `dist/assets` contains all Calcite assets
- [x] 3.5 `npm run test:e2e` passes on Node 24 (15/15). Note: Playwright reuses any server already on port 3000 — stop other dev servers first (an earlier run hit a different app's server and failed)
- [x] 3.6 Pushed on Node 24; Husky `pre-push` ran unit and e2e tests and passed
- [ ] 3.7 PR #52 opened and merged with CI green. NOT DONE at archive time: run `manual-deploy-dev` to validate the fresh-install (no lockfile) deploy path

## 4. Docs

- [x] 4.1 Document the Node 24 requirement in `README.md` and `.github/copilot-instructions.md`
- [x] 4.2 Issue #51 closed via PR #52; change archived
