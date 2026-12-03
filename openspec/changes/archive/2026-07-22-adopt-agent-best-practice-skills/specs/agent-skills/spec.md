## ADDED Requirements

### Requirement: Curated agent skills directory
The template SHALL ship a `.agents/skills/` directory containing the following skills, each with its own subdirectory holding at minimum a `SKILL.md`: `conventional-branch`, `conventional-commit`, `dependabot`, `github-actions-hardening`, `premium-frontend-ui`, `react-audit-grep-patterns`, `react18-dep-compatibility`, `react19-concurrent-patterns`, `react19-source-patterns`, `react19-test-patterns`, `secret-scanning`, `security-review`.

#### Scenario: Skill directory present after fork
- **WHEN** a new project is created from this template
- **THEN** `.agents/skills/` exists with all 12 named skill subdirectories, each containing a `SKILL.md` with frontmatter (`name`, `description`) intact

#### Scenario: Skill provenance is traceable
- **WHEN** a maintainer inspects any skill under `.agents/skills/`
- **THEN** the `SKILL.md` frontmatter `metadata` block retains its original `github-path`, `github-repo`, and `github-tree-sha` so it can be diffed against the upstream source

### Requirement: Esri/Calcite design-pattern skill
The template SHALL ship `.github/skills/esri/calcite-design-patterns/SKILL.md`, namespaced under `esri` alongside the template's existing `openspec-*` process skills in `.github/skills/`.

#### Scenario: Calcite skill present after fork
- **WHEN** a new project is created from this template
- **THEN** `.github/skills/esri/calcite-design-patterns/SKILL.md` exists and `.github/skills/` still contains the pre-existing `openspec-apply-change`, `openspec-archive-change`, `openspec-explore`, and `openspec-propose` skills unchanged

### Requirement: Documentation maintenance workflow
The template SHALL provide a `.github/prompts/doc-update.prompt.md` prompt and a corresponding "Documentation Maintenance" section in `.github/copilot-instructions.md`, generalized for the template (no parcel-analytics-specific domain references), describing which docs to review after a change and when.

#### Scenario: Doc-update prompt is invocable
- **WHEN** a contributor runs `/doc-update` or references `.github/prompts/doc-update.prompt.md` after making a change
- **THEN** the prompt guides them through checking `README.md`, `.github/copilot-instructions.md`, and `openspec/` artifacts for staleness, using only template-generic section names (no references to workspace tabs, chat store, or other parcel-analytics-specific concepts)

### Requirement: README references agent skills
The template's `README.md` SHALL include a section describing the `.agents/skills/` and `.github/skills/` directories (what they contain and why), so a developer forking the template discovers them without having to browse the filesystem first.

#### Scenario: Skills discoverable from README
- **WHEN** a developer reads `README.md` top to bottom
- **THEN** they find a section naming both `.agents/skills/` and `.github/skills/esri/` (and the pre-existing `.github/skills/openspec-*`), summarizing what each skill is for, and linking to `.github/copilot-instructions.md` for further detail

### Requirement: Git-hooks vs agent-skills enforcement comparison
The template SHALL document, in `.github/copilot-instructions.md`, a short comparison of git-hook-based enforcement (Husky `pre-commit`/`pre-push` + lint-staged) versus agent-instruction-based enforcement (skills such as `conventional-commit`/`conventional-branch`), stating what each mechanism catches and what it misses.

#### Scenario: Comparison is discoverable
- **WHEN** a contributor reads `.github/copilot-instructions.md`
- **THEN** they find a section explaining that Husky hooks deterministically block a commit/push on lint/format/test failure regardless of which tool made the change, while skills guide the agent's behavior proactively (e.g., naming branches/commits correctly, flagging insecure workflow patterns) but do not block anything on their own

### Requirement: Self-audit of template using new skills
After the skills above are added, the template repository SHALL be audited using the applicable new skills (`github-actions-hardening` against `.github/workflows/*.yml`, `secret-scanning`/`security-review` against `src/` and config files, `dependabot` against `.github/dependabot.yml` presence/config, `conventional-branch`/`conventional-commit` against current branch and recent commit conventions), and any real findings SHALL be fixed in this change rather than merely reported.

#### Scenario: Workflow hardening findings are fixed
- **WHEN** the `github-actions-hardening` skill is applied to the 4 files in `.github/workflows/`
- **THEN** any genuine finding (e.g., unpinned third-party action, over-scoped `GITHUB_TOKEN` permissions, unsafe `${{ }}` interpolation of untrusted input) is corrected in the workflow file as part of this change

#### Scenario: No actionable findings still requires a recorded outcome
- **WHEN** an applicable skill audit yields no actionable in-repo finding
- **THEN** that outcome is still recorded (e.g., in the change's task notes) so the audit pass is demonstrably complete, not silently skipped
