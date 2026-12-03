## 1. Copy `.agents/skills/` from downstream project

- [x] 1.1 Create `.agents/skills/` in the template
- [x] 1.2 Copy `conventional-branch/` (SKILL.md) from `geoxc-national-parcel-analytics-ai-v2`
- [x] 1.3 Copy `conventional-commit/` (SKILL.md)
- [x] 1.4 Copy `dependabot/` (SKILL.md + references/)
- [x] 1.5 Copy `github-actions-hardening/` (SKILL.md + references/)
- [x] 1.6 Copy `premium-frontend-ui/` (SKILL.md)
- [x] 1.7 Copy `react-audit-grep-patterns/` (SKILL.md + references/)
- [x] 1.8 Copy `react18-dep-compatibility/` (SKILL.md + references/)
- [x] 1.9 Copy `react19-concurrent-patterns/` (SKILL.md + references/)
- [x] 1.10 Copy `react19-source-patterns/` (SKILL.md + references/)
- [x] 1.11 Copy `react19-test-patterns/` (SKILL.md)
- [x] 1.12 Copy `secret-scanning/` (SKILL.md + references/)
- [x] 1.13 Copy `security-review/` (SKILL.md + references/)
- [x] 1.14 Verify all 12 `SKILL.md` files retain their original frontmatter (`name`, `description`, `metadata.github-path/github-repo/github-tree-sha`) unmodified

## 2. Add Esri/Calcite design-pattern skill

- [x] 2.1 Create `.github/skills/esri/calcite-design-patterns/` in the template
- [x] 2.2 Copy `SKILL.md` from `geoxc-national-parcel-analytics-ai-v2`'s `.github/skills/esri/calcite-design-patterns/`
- [x] 2.3 Confirm existing `.github/skills/openspec-*` directories are untouched

## 3. Add documentation-maintenance workflow

- [x] 3.1 Create `.github/prompts/doc-update.prompt.md`, generalized from the downstream version (replace parcel-analytics-specific doc targets — e.g. `openspec/config.yaml` context references, domain-specific tables — with template-generic equivalents that match this repo's actual docs: `README.md`, `.github/copilot-instructions.md`, `openspec/changes/*/tasks.md`)
- [x] 3.2 Add a "Documentation Maintenance" section to `.github/copilot-instructions.md` mirroring the downstream structure (what changed → what to check → what doesn't need updates → commit message convention), generalized for this template

## 4. Document git-hooks vs agent-skills enforcement

- [x] 4.1 Add a short section to `.github/copilot-instructions.md` (near the doc-maintenance section or a new "Enforcement Mechanisms" section) comparing Husky pre-commit/pre-push + lint-staged (deterministic, blocks on failure) against `.agents/skills/`-driven guidance (proactive, non-blocking, shapes agent behavior for branch/commit naming, security review, workflow hardening) — note what each catches and what it misses

## 5. Update README

- [x] 5.1 Add a new "Agent Skills & Practices" section in `README.md` (after "Features", before "Instructions" or "Issues") that lists both skill directories (`.agents/skills/` and `.github/skills/esri/` plus the existing `.github/skills/openspec-*`), briefly names each skill and what it's for, and links to `.github/copilot-instructions.md` for the enforcement-mechanisms and doc-maintenance details
- [x] 5.2 Cross-link: from the new README section to `.github/copilot-instructions.md`, and from `.github/copilot-instructions.md`'s new sections back to this openspec change (`openspec/changes/adopt-agent-best-practice-skills/`) so future readers can find the rationale

## 6. Self-audit the template with the new skills and fix findings

- [x] 6.1 Apply `github-actions-hardening` to all 4 files in `.github/workflows/` (`deploy-on-tag-to-prod.yml`, `deploy-push-to-dev.yml`, `manual-deploy-dev.yml`, `manual-deploy-prod.yml`); record findings and fix any real ones (action pinning, token permissions, untrusted-input interpolation)
- [x] 6.2 Apply `secret-scanning` guidance: check whether `.github/dependabot.yml` / repo settings reference secret scanning, and scan tracked files for hardcoded credentials; fix or note findings
- [x] 6.3 Apply `security-review` over `src/` and root config files (`vite.config.js`, `src/config.ts` and friends) for injection/auth/secret-exposure issues; fix any real, high-confidence finding
- [x] 6.4 Apply `dependabot` skill: verify `.github/dependabot.yml` exists and covers all present ecosystems (npm, github-actions); create/update it if missing or incomplete
- [x] 6.5 Apply `conventional-branch`/`conventional-commit` skills: check current branch name and recent commit messages for conformance; fix the working branch name if non-conforming (or note why not, e.g. protected/default branch)
- [x] 6.6 Record the outcome of each audit item (fixed / no finding / deferred with reason) in this tasks file so the pass is demonstrably complete

### Audit Findings (recorded per 6.6)

| # | Skill | Scope | Outcome |
|---|---|---|---|
| 1 | `github-actions-hardening` | All 4 `.github/workflows/*.yml` | **Fixed (HIGH):** `aws-actions/configure-aws-credentials@v4` (third-party, mutable tag) was SHA-pinned to `7474bc4690e29a8392af63c5b98e7449536d5c3a # v4.3.1` in all 4 files. **Fixed (MEDIUM):** `permissions:` block was over-scoped (`contents: write`, `actions: write`, `id-token: write`) though no job writes repo contents or manages workflows; reduced to `contents: read` + `id-token: write` (required for the AWS OIDC step) in all 4 files. **Deferred (LOW):** first-party `actions/checkout@v4` / `actions/setup-node@v4` remain tag-pinned — SHA-pinning first-party actions is a hardening nicety, not a real risk, and left as-is to keep diffs minimal. No script-injection sinks found (`${{ github.event.inputs.branch }}` only flows into an action's `ref:` input, never into a `run:` shell string). |
| 2 | `secret-scanning` | Repo-wide grep for credential patterns (AWS keys, private keys, Slack/GitHub tokens) + `.gitignore` review | **No finding.** No hardcoded credentials in tracked files (the only regex hit was the skill's own reference doc listing the patterns themselves). `.env` is already gitignored. |
| 3 | `security-review` | `src/` (config, auth store, stores) + `vite.config.js` | **No finding.** `config.dev.ts`/`config.prod.ts` only contain a public OAuth `applicationId` and public portal/web-map IDs (not secrets — ArcGIS SPA OAuth uses a public client, no client secret). `authentication.ts` uses the standard `IdentityManager`/`OAuthInfo` public-client flow correctly; no secret exposure, injection, or auth-logic issues found. |
| 4 | `dependabot` | `.github/dependabot.yml` presence/coverage | **Fixed (missing entirely).** Created `.github/dependabot.yml` covering the two ecosystems present in this repo: `npm` (root `package.json`, weekly, with an `@arcgis/*`/`@esri/*` update group) and `github-actions` (`.github/workflows/*.yml`, weekly). |
| 5 | `conventional-branch` | Current branch `14-best-skills-and-review` | **Deferred, not renamed.** Every branch in this repo's history (`1-update-template-with-github-workflows-for-deployment`, `3-add-environment-configs`, `6-set-up-testing-and-ai-frameworks`, `8-config-loader`, `10-migrate-to-version-5-of-the-sdk`, `12-archive-change-for-migration-to-v5-js`) follows an established `<issue-number>-<description>` convention, not the Conventional Branch `<type>/<description>` spec. Renaming only this branch would break from that established, consistent repo convention rather than align with it, and the branch already has a remote tracking ref (`origin/14-best-skills-and-review`). Recommendation: keep the `<issue-number>-<description>` convention for this repo going forward rather than adopt Conventional Branch, since it's already consistently applied. |
| 6 | `conventional-commit` | Last 10 commits on `main` | **Deferred, not rewritten.** Mixed conformance: some recent commits follow Conventional Commits (`docs(openspec): update spec to reflect getConfig() accessor pattern`), others don't (`Upgrade to ArcGIS Maps SDK/map-components 5.1.13 and Calcite 5.1.2`). Rewriting published/shared git history to "fix" past commit messages is unsafe (would require a force-push and break other branches/clones) and out of scope for this change. Recommendation: apply the `conventional-commit` skill going forward for new commits; no retroactive fix applied. |

## 6a. Full application code review using the newly added skills

Following adoption, a full review of `src/` was run against the applicable new skills (`calcite-design-patterns`, `react19-source-patterns`) plus general code-quality checks. Findings were triaged into "fix now" (small, mechanical, low-risk) vs. "file as a new issue" (larger design decisions) per user direction.

### Fixed in this branch

| # | Skill / area | Finding | Fix |
|---|---|---|---|
| 1 | `calcite-design-patterns` | `src/main.css` dark-mode variable overrides used `.calcite-mode-dark, :root` — tied specificity with Calcite's own `.calcite-mode-dark {...}` block, exactly the "known gotcha" the skill documents (override can silently lose depending on stylesheet load order) | Raised selector specificity to `body.calcite-mode-dark, :root` |
| 2 | `react19-source-patterns` | Unused `import React from 'react'` in 6 files (`App`, `main.tsx`, `ErrorAlert`, `SceneView`, `MapView`, `Identity`) under the `jsx: "react-jsx"` automatic runtime — only "used" per eslint-plugin-react's legacy `jsx-uses-react` rule | Removed the unused default imports, keeping only needed named imports (e.g. `StrictMode`, `useState`) |
| 2b | root cause of #2 | `eslint.config.js` used only `pluginReact.configs.flat.recommended`, which still enforces the pre-automatic-runtime `react/react-in-jsx-scope` rule — removing the unused imports initially caused 26 new lint errors demanding `React` be back in scope | Added `pluginReact.configs.flat["jsx-runtime"]` to `eslint.config.js`, the correct config for React 19's automatic JSX runtime; this also resolved the rule conflict without reintroducing the unused imports |
| 3 | dead code | Leftover `console.log('MapView ready', event)` in `MapView/index.tsx`, absent from the near-identical `SceneView/index.tsx` | Removed the debug log |
| 4 | pre-existing lint errors | `useRef<any>` ×2 in `Identity/index.tsx`; unused `PANEL_KEYS` (assigned but only used as a type) in `ToolPanel/index.tsx` | Typed the refs as `HTMLCalciteNavigationUserElement` / `HTMLCalcitePopoverElement` (types shipped by `@esri/calcite-components`); replaced `PANEL_KEYS` + `typeof PANEL_KEYS[number]` with a direct `PanelKey` union type literal |

Validated after fixes: `npx eslint .` (0 errors, down from 3 pre-existing + eliminates need for `React` import churn), `npm run typecheck` (clean), `npm run test:run` (13 files / 85 tests passed).

### Filed as new issues (not fixed in this branch — larger design decisions)

| # | Area | Issue |
|---|---|---|
| 5 | Config/versioning | [#17 — Decouple ArcGIS Maps SDK theme CDN version from pinned package version](https://github.com/esri-codehub/geoxc-arcgis-template/issues/17) |
| 6 | Code duplication | [#16 — Extract shared view-ready/hash-sync logic from MapView and SceneView](https://github.com/esri-codehub/geoxc-arcgis-template/issues/16) |
| 7 | TypeScript config | [#15 — Evaluate enabling full TypeScript strict mode](https://github.com/esri-codehub/geoxc-arcgis-template/issues/15) |

## 7. Validate

- [x] 7.1 Run `npx eslint .` and confirm no new lint errors introduced — initial run showed 0 new errors from the skills-adoption files (3 pre-existing errors in `src/components/Identity`/`ToolPanel` untouched by that pass); a subsequent full code-review pass (§6a) fixed those pre-existing errors directly and also fixed a config gap (missing `jsx-runtime` eslint-plugin-react config for React 19's automatic JSX runtime) — final state: 0 lint errors repo-wide
- [x] 7.2 Run `npm run test:run` and confirm all unit tests still pass — 13 test files, 85 tests, all passed
- [x] 7.3 Confirm no unrelated files were modified and all new files are properly tracked by git — `git status --porcelain` shows only the files scoped by this change's tasks plus the §6a code-review fixes: `.agents/`, `.github/skills/esri/`, `.github/dependabot.yml`, `.github/prompts/doc-update.prompt.md`, `.github/copilot-instructions.md`, `README.md`, 4 workflow files, `eslint.config.js`, 7 `src/` component/config files, and this change's own `openspec/changes/` directory
