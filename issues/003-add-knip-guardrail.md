# [Issue] Add Knip Guardrail

## Summary
Add Knip to detect unused code/files/dependencies.

## Requirements
- Install knip.
- Add config for project entry points and known ignores.
- Add script command to run knip.

## Acceptance Criteria
- [x] Knip config exists.
- [x] `bun run knip` exists.
- [x] `bun run knip` passes.

## Notes
Implemented with `knip.json` and curated ignore list for framework/build-only dependencies.
