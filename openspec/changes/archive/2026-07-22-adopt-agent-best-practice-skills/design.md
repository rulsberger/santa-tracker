## Context

This template (`geoxc-arcgis-template`) is the starting point for downstream ArcGIS + React + Calcite projects. One downstream fork, `geoxc-national-parcel-analytics-ai-v2`, has independently accumulated a set of Copilot agent skills under `.agents/skills/` (sourced from `github/awesome-copilot`), an `esri`-namespaced Calcite skill under `.github/skills/esri/calcite-design-patterns`, and a `doc-update` prompt + copilot-instructions section for documentation upkeep. None of this exists in the template today, so every new project forked from the template has to rediscover and re-add it by hand — which is exactly the drift this change closes.

The template already ships Husky (`pre-commit` → `lint-staged`, `pre-push` → `test:run` + `test:e2e`) identical to the downstream project, so hook-based enforcement is already solved and out of scope here except for a short comparison write-up contrasting it with skill-based (agent-instruction) guidance.

## Goals / Non-Goals

**Goals:**
- Ship the same 12 `.agents/skills/` skills used downstream, unmodified in content (they are generic, not project-specific), so any future fork starts with them.
- Ship `.github/skills/esri/calcite-design-patterns` under the same `esri` namespace used downstream for consistency across projects.
- Add a generalized (non-parcel-analytics-specific) `doc-update` prompt and "Documentation Maintenance" section to `copilot-instructions.md`.
- Document a git-hooks-vs-agent-skills comparison so users understand which mechanism catches what.
- Use the newly added skills to actually audit this template repo (workflows, secrets posture, Dependabot config, branch/commit conventions) and fix genuine findings.

**Non-Goals:**
- Not modifying skill content to be template-specific — skills stay generic so they transfer cleanly to any fork.
- Not changing the existing Husky/lint-staged setup (already consistent between both repos).
- Not introducing new build/lint/test tooling beyond what an audit finding strictly requires to fix.
- Not backporting parcel-analytics-specific copilot-instructions content (workspace tabs, chat store, dark-mode-only theming) — only the generic doc-update workflow section.

## Decisions

1. **Copy skills verbatim from the downstream project rather than re-fetching from `github/awesome-copilot`.** The downstream copies are already vetted/in use; re-fetching risks pulling a newer, unvalidated revision and introduces network dependency during this change. Each `SKILL.md` retains its original `metadata.github-path`/`github-tree-sha` provenance so future updates can be diffed against upstream.

2. **Place skills at `.agents/skills/` (flat, one dir per skill) mirroring the downstream layout exactly**, rather than nesting them under a namespace. This matches the existing convention in the sibling project and keeps the two repos diffable.

3. **Namespace the Calcite skill under `.github/skills/esri/calcite-design-patterns`** (not flat under `.github/skills/`) to match the downstream layout, distinguishing Esri/Calcite-specific skills from the template's own `openspec-*` process skills that already live flat in `.github/skills/`.

4. **Generalize, not copy verbatim, the `doc-update` prompt and copilot-instructions section.** The downstream version references parcel-analytics-specific tables (workspace tabs, chat store, config.dev/prod split) that don't exist in the template. The template version keeps the same checklist structure (README → copilot-instructions → openspec/config.yaml → tasks.md → commit) but with template-generic wording.

5. **Enforcement comparison lives as a short section in `copilot-instructions.md`** (not a standalone file) so it's discoverable alongside the tooling it describes, per the "no stray planning markdown files" convention — this is documentation the user explicitly asked to keep, not a planning artifact.

6. **Audit pass fixes real findings in-place** rather than filing them as follow-up issues, per user's explicit choice — scope is capped to what the newly added skills (github-actions-hardening, secret-scanning, security-review, dependabot, conventional-branch/commit) flag in this repo's own workflows/config/history, not a full app security audit.

## Risks / Trade-offs

- **[Risk]** Copying 12 skills' worth of reference material verbatim could pull in guidance irrelevant to this template (e.g., React 18→19 migration audits, when the template is already on React 19) → **Mitigation**: keep them as-is per user's explicit choice; they still help any fork that later needs migration guidance, and cost is just extra files, not runtime weight.
- **[Risk]** Generalizing `doc-update.prompt.md` could drift from the downstream version over time → **Mitigation**: keep the same section structure/step order so future template updates can be diffed and reapplied downstream.
- **[Risk]** The audit-and-fix pass could surface issues that are debatable or require infrastructure access (e.g., enabling GitHub secret scanning at the org level) → **Mitigation**: only fix what's directly actionable in-repo (workflow YAML, dependabot.yml, branch names); note anything requiring org/GitHub-settings changes as a follow-up rather than forcing it into this change.

## Migration Plan

1. Add `.agents/skills/*` (12 skills copied from downstream).
2. Add `.github/skills/esri/calcite-design-patterns` (copied from downstream).
3. Add `.github/prompts/doc-update.prompt.md` (generalized) and update `.github/copilot-instructions.md` with the Documentation Maintenance section and the git-hooks-vs-agent-skills comparison.
4. Update `README.md` to mention the skills directories.
5. Run the audit pass (github-actions-hardening on 4 workflows, secret-scanning/security-review over `src`/config, dependabot config check, conventional-branch/commit conformance check) and apply fixes for real findings.
6. Validate: `npx eslint .`, `npm run test:run`, and a manual review that Husky hooks still pass (`npx lint-staged` dry run not required since no source files change unless the audit fixes something).

No rollback complexity — this is purely additive documentation/tooling plus, at most, small workflow/config hardening edits, all revertable via git.

## Open Questions

None outstanding — scope, skill selection, and audit-fix behavior were confirmed with the user before writing this design.
