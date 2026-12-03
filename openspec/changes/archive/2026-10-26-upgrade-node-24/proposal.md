## Why

Node 20 reached end-of-life in April 2026 (issue #51). CI, deploy workflows, and `package.json` still target Node 20, so builds run on an unsupported runtime that no longer receives security fixes. Node 24 is the current LTS and should be the baseline.

## What Changes

- Update `actions/setup-node` `node-version` from `20` to `24` in all five workflows (`ci.yml`, `deploy-on-tag-to-prod.yml`, `deploy-push-to-dev.yml`, `manual-deploy-dev.yml`, `manual-deploy-prod.yml`).
- Change `engines.node` in `package.json` from `>=20` to `>=24`.
- Add a single source of truth for the Node version (`.nvmrc`) so local dev and CI agree.
- Verify the full toolchain (Vite 8, Vitest 3, Playwright, ESLint, Husky, `cpx`, happy-dom, Calcite/ArcGIS packages) installs and passes on Node 24, and fix any incompatibilities found.
- Refresh `package-lock.json` on Node 24 and confirm the deploy workflows' `rm -rf node_modules package-lock.json` step still behaves.
- Update docs that mention the Node version.

## Capabilities

### New Capabilities
- `node-runtime`: Defines the supported Node.js runtime version for local development, CI, and deployment, and the verification required when it changes.

### Modified Capabilities

## Impact

- `.github/workflows/*.yml` (5 files), `package.json`, `package-lock.json`, new `.nvmrc`.
- `README.md`, `.github/copilot-instructions.md`, `openspec/config.yaml` (docs/context).
- Contributors on Node < 24 will get an engines warning/failure; Husky hooks (`pre-commit`, `pre-push`) run under the developer's Node.
- No application source or runtime browser behavior changes expected; risk is confined to tooling/build.
