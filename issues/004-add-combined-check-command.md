# [Issue] Add Combined Check Command

## Summary
Provide a single guardrail command that runs all local quality gates.

## Requirements
- Add `check` script that runs typecheck, lint, knip, and tests.
- Ensure checks run in deterministic order and fail fast.

## Acceptance Criteria
- [x] `bun run check` exists.
- [x] `bun run check` executes all four stages.
- [x] All stages pass locally.

## Notes
Implemented via `package.json` script chain:
`bun run typecheck && bun run lint && bun run knip && bun run test`.
