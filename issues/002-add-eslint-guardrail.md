# [Issue] Add ESLint Guardrail

## Summary
Add ESLint with TypeScript support and a stable baseline config.

## Requirements
- Install ESLint and TypeScript ESLint tooling.
- Add root lint configuration.
- Add a script command for linting.

## Acceptance Criteria
- [x] ESLint config exists.
- [x] `bun run lint` exists.
- [x] `bun run lint` passes.

## Notes
Implemented with `eslint.config.mjs` using flat config + `typescript-eslint`.
