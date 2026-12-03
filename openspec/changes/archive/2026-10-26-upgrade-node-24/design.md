## Context

Node 20 is hardcoded in five workflows and `engines` (`>=20`). The app is a Vite 8 / React 19 SPA; Node is used only for tooling (Vite, Vitest + happy-dom, Playwright, ESLint, Husky, `cpx` postbuild). Deploy workflows delete `node_modules` and `package-lock.json` before install, so they resolve fresh dependencies on the CI Node version. The dev machine currently runs Node 23.11 (odd, non-LTS).

## Goals / Non-Goals

**Goals:**
- Move CI, deploy, and local baseline to Node 24 LTS.
- Prove no regression across lint, unit, build, e2e, and hooks.
- Keep Node version defined in one obvious place for contributors.

**Non-Goals:**
- Upgrading unrelated dependencies (Vitest 3 → 4, ESLint major, etc.) unless Node 24 forces it.
- Changing app code or browser targets.

## Decisions

- **`.nvmrc` with `24`** plus `engines.node: ">=24"`; CI and the automatic deploy workflows use `node-version-file: .nvmrc` to avoid drift. The two manual deploy workflows use a literal `node-version: 24` because they check out a user-chosen ref that may predate `.nvmrc` (rollbacks of older refs would otherwise fail in `setup-node`).
- **Floor of `>=24`** rather than `^24`: avoids blocking future LTS (26) users while matching the deprecation reason.
- **Fix-forward on incompatibilities**: if a dev dependency fails on 24, bump the minimum compatible version rather than pin Node lower.
- **Lockfile regenerated on Node 24** to catch changed optional/native deps (e.g., Playwright, rollup/rolldown binaries).

## Risks / Trade-offs

- `cpx` (v1.5, unmaintained) → already replaced with `fs.cpSync` in `postbuild` (mirrors the approach in geoxc-national-parcel-analytics-ai-v2); no longer a risk.
- Native/optional binaries (rolldown, esbuild, Playwright browsers) → covered by clean `npm ci` and e2e run.
- `NODE_OPTIONS=--max_old_space_size=4096` in build steps: behavior with V8 in Node 24 should be unchanged; confirm build memory and time.
- Developers on Node 20/22 are blocked by `engines`; mitigated by docs and `.nvmrc`.
- Husky hooks run on contributor's Node; a version manager is needed to avoid confusion.
- Deploy workflows resolving fresh dependencies (no lockfile) can surface different versions than CI; verify via a manual dev deploy before the prod tag.
- Rollback: revert the version bumps (single commit); no data/state migration involved.
