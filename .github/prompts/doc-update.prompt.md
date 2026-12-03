---
description: Review and update documentation before committing a change
---

Review all documentation affected by the changes in the current working set and update anything that is out of date before committing. Follow the checklist below in order.

## Step 1 — Understand the change

Summarize what was changed. Identify the change type:
- `feat` — new feature or user-facing capability
- `fix` — bug fix
- `refactor` — code restructure, no behavior change
- `docs` — documentation only
- `test` — tests only
- `chore` — dependencies, tooling, config

If the change is a `fix`, `test`, or style/formatting only, documentation updates are likely unnecessary — confirm and skip to Step 5.

## Step 2 — Check README.md

Open `README.md` and ask:
- [ ] Does the **Features** list still accurately describe what the app does?
- [ ] Did this change add, remove, or significantly alter a user-facing capability?
- [ ] Did this change add, remove, or rename an entry under `.agents/skills/` or `.github/skills/`? → Update the "Agent Skills & Practices" section.

**Update if:** a new feature was added or an existing one was significantly changed.

**Do not update if:** the change is internal (refactor, test, bug fix with no behavior change).

## Step 3 — Check .github/copilot-instructions.md

Open `.github/copilot-instructions.md` and ask:

**Architecture section:**
- [ ] Was a new component added to `src/components/`? → Update the component list.
- [ ] Was a new MobX store added or an existing one significantly changed? → Update the State management description.
- [ ] Was the config loader pattern changed? → Update the Configuration description.

**Key Conventions section:**
- [ ] Was a new coding pattern introduced (e.g., new hook pattern, new import convention, new typing approach)?
- [ ] Was an existing convention changed or superseded?

**Agent Skills & Enforcement Mechanisms section:**
- [ ] Was a skill added, removed, or updated under `.agents/skills/` or `.github/skills/`? → Update the listing.
- [ ] Did a Husky hook (`pre-commit`/`pre-push`) or `lint-staged` config change? → Update the enforcement-mechanisms description.

**Update if:** any architectural decision, convention, or enforcement mechanism is now different from what's documented.

## Step 4 — Check openspec/config.yaml

Open `openspec/config.yaml` and ask:
- [ ] Was a new dependency added to `package.json`? → Update the tech stack list in `context`, if populated.
- [ ] Was domain knowledge added (new data source, new integration, new deployment target)?
- [ ] Were any conventions changed that are documented here?

**Update if:** the tech stack, dependencies, or domain knowledge context is stale.

## Step 5 — Check OpenSpec tasks (if applicable)

If this change implements work tracked in `openspec/changes/`:
- [ ] Are completed tasks marked `- [x]` in `tasks.md`?
- [ ] Is there an active change that should be archived? (All tasks checked = ready to archive with `/opsx:archive`)

## Step 6 — Commit

Once documentation is confirmed current, compose the commit message using conventional commits:

```
<type>(<scope>): <short description>

<optional body — what changed and why>

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
```

**Type:** feat | fix | docs | refactor | test | chore
**Scope (optional):** component name, store name, or area (e.g., `map`, `auth`, `config`, `e2e`)

**Examples:**
```
feat(tool-panel): add basemap switcher panel
docs: update README features list
refactor(auth): simplify token refresh logic
chore(deps): upgrade arcgis map-components to 5.2
```
