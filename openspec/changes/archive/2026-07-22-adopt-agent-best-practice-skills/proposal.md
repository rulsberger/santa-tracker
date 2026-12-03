## Why

The sibling project `geoxc-national-parcel-analytics-ai-v2` (forked from this template) has since adopted a curated set of Copilot agent skills (`.agents/skills/`) plus a `calcite-design-patterns` skill and a `doc-update` documentation-maintenance workflow that do not exist in this template yet. These are general best practices (React 19 patterns/migration auditing, conventional commits/branches, Dependabot, GitHub Actions hardening, secret scanning, security review, premium frontend UI, and Calcite design patterns) that should live in the template so every project generated from it starts with them already in place, instead of each downstream project re-discovering and re-adding them independently.

## What Changes

- Add `.agents/skills/` to the template containing all 12 skills currently used downstream: `conventional-branch`, `conventional-commit`, `dependabot`, `github-actions-hardening`, `premium-frontend-ui`, `react-audit-grep-patterns`, `react18-dep-compatibility`, `react19-concurrent-patterns`, `react19-source-patterns`, `react19-test-patterns`, `secret-scanning`, `security-review` (each with its `SKILL.md` and `references/`).
- Add `.github/skills/esri/calcite-design-patterns` (moved/namespaced under an `esri` group to match the downstream layout).
- Add `.github/prompts/doc-update.prompt.md` and a "Documentation Maintenance" section to `.github/copilot-instructions.md`, generalized for the template (not the parcel-analytics domain specifics).
- Add a short doc comparing git-hook enforcement (Husky `pre-commit`/`pre-push` + lint-staged, already present in the template) against agent-instruction enforcement (skills like `conventional-commit`/`conventional-branch`) — what each mechanism catches, what it misses, and why both are kept.
- Run the newly added skills as an audit pass against this template repo itself (GitHub Actions hardening on the 4 deploy workflows, secret scanning / security review over `src` and config, Dependabot config presence/config check, conventional-branch/commit conformance) and fix any real findings turned up (not just report them).
- Update `README.md` and/or `.github/copilot-instructions.md` to document the new `.agents/skills/` and `.github/skills/esri/` directories so users of the template know skills exist and how they're invoked.

## Capabilities

### New Capabilities
- `agent-skills`: Establishes a curated `.agents/skills/` + `.github/skills/esri/` directory of Copilot agent skills shipped with the template (best-practice guidance for React/testing/migration, git conventions, dependency/security automation, and Calcite UI patterns), plus the `doc-update` documentation-maintenance workflow and a git-hooks-vs-agent-skills enforcement comparison note.

### Modified Capabilities
(none — no existing spec's requirements change)

## Impact

- Affected paths: `.agents/skills/**` (new), `.github/skills/esri/**` (new), `.github/prompts/doc-update.prompt.md` (new), `.github/copilot-instructions.md` (updated), `README.md` (updated), potentially `.github/workflows/*.yml` and `.github/dependabot.yml` if the audit pass surfaces real hardening gaps.
- No changes to application source code, build tooling, or runtime dependencies are anticipated; this is additive documentation/agent-guidance tooling plus targeted CI/security hardening fixes if the audit finds issues.
- No breaking changes.
