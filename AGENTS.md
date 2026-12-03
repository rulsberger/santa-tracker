# AGENTS.md

Guidance for AI coding agents working in this repository.

The authoritative project guide is [`.github/copilot-instructions.md`](.github/copilot-instructions.md). Read it first: it covers commands, architecture, conventions, common tasks, skills and the documentation-maintenance checklist.

## Essentials

- React 19 + TypeScript 7 + Vite, ArcGIS Maps SDK and Calcite used as **web components** (each one must be imported individually).
- Requires Node 24+ (`.nvmrc`). Install with `npm install`.
- Verify every change with: `npm run lint`, `npm run typecheck`, `npm run test:run`, and `npm run test:e2e` when UI behaviour changes.
- Format changed files with Oxfmt (`npm run format -- <files>` or `npx oxfmt <files>`), single quotes, 120 columns. Never run `oxfmt` or `npm run format` without file arguments; it rewrites the whole repo.
- Config lives in `src/config.dev.ts`, `src/config.prod.ts` and `src/config.test.ts`. Do not commit real local IDs or edit `config.test.ts`.
- Use conventional commits and conventional branch names (see `.agents/skills/conventional-commit` and `conventional-branch`).
- Larger changes go through OpenSpec (`openspec/`, `.github/prompts/opsx-*.prompt.md`).
- Update `README.md` and `.github/copilot-instructions.md` when behaviour, architecture or conventions change.
