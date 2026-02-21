---
title: "004 - Movement Command UI and Path Validation"
status: "done"
priority: 4
owner: "agent"
user_test: "user-test/004-movement-command-ui-and-path-validation.md"
user_test_status: "passed"
labels:
  - battle-ui
  - movement
  - commands
---

# 004 - Movement Command UI and Path Validation

## Goal
Allow the active player to submit legal movement paths from UI and receive immediate authoritative position updates.

## User Stories
- As the active player, I can select a path and move my unit.
- As the active player, I get clear feedback when a move is invalid.
- As the non-active player, I cannot submit movement commands.

## Scope
- Path selection interaction on battle grid.
- Submit `move` command with `expectedRevision` and `clientActionId`.
- Apply accepted server result to UI state.
- Surface rejection reasons (out-of-bounds, blocked, insufficient movement points, wrong turn).

## Out of Scope
- Action commands (`weapon`, `ability`) and wait command behavior.

## Technical Approach
- Add local path selection buffer and reset behavior after resolve.
- Integrate movement command call in API client.
- Ensure optimistic visualization does not replace authoritative state write.

## Deliverables
- End-to-end movement command flow in UI.
- Validation/error messages for rejected paths.

## Acceptance Criteria
- [x] Active unit can move to a legal destination using contiguous path input.
- [x] Illegal paths do not mutate final state and show clear error feedback.
- [x] Movement command increments revision and updates unit position from response payload.
- [x] Movement controls are disabled when it is not local player's turn.

## Validation Plan
- Playwright happy path move and multiple invalid path attempts.
- Verify rejection messages and unchanged state on failures.

## Dependencies
- `002` local side turn gating.
- `003` battle read model rendering.

## Risks and Split Points
- Risk: Complex path UX slows delivery.
- Split option: deliver click-to-adjacent movement first, then multi-step path authoring follow-up.

## Documentation Impact
- tight-update

## Execution Notes
- Added deterministic adjacent move target controls for active unit in battle commands panel:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
- Hardened API request header handling to preserve custom headers (including `x-player-side`) across command submissions:
  - `/Users/jacobcolling/tactical-codex/src/lib/game-api.ts`
- Restarted dev server during validation to clear stale hot-reload runtime and confirm command header behavior.

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/004-movement-command-ui-and-path-validation.md`
- Ticket closed after implementation, user-test pass evidence, and guardrail checks.
