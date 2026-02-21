# [Issue] Add TypeCheck Guardrail

## Summary
Add a repository-level TypeScript typecheck command for CI/local verification.

## Requirements
- Add a script command to run TypeScript type checking without emitting files.
- Ensure current project code typechecks under strict settings.

## Acceptance Criteria
- [x] `bun run typecheck` exists.
- [x] `bun run typecheck` passes.

## Notes
Implemented via `package.json` script `typecheck: bunx tsc --noEmit` and `build.ts` typing fixes.
