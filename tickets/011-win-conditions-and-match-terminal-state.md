---
title: "011 - Win Conditions and Match Terminal State"
status: "done"
priority: 11
owner: "agent"
user_test: "user-test/011-win-conditions-and-match-terminal-state.md"
user_test_status: "passed"
labels:
  - battle-engine
  - lifecycle
  - rules
---

# 011 - Win Conditions and Match Terminal State

## Goal
Finalize match lifecycle so objective/elimination outcomes transition to terminal state with winner metadata and command lockout.

## User Stories
- As a player, I can see when the match is won/lost and by which side.
- As a player, no further move/action/wait commands can mutate state after completion.
- As a tester, I can verify deterministic end-of-match behavior.

## Scope
- Evaluate win conditions after relevant command resolutions.
- Persist terminal metadata (`winner`, reason, completed timestamp).
- Emit `battle.completed` payload with reason and side.
- Update UI with post-match banner and disabled controls.

## Out of Scope
- Ranked progression or post-match rewards.

## Technical Approach
- Expand match status/result schema in server state model.
- Enforce command reject path when status is terminal.
- Frontend battle HUD reacts to completed state and freezes controls.

## Deliverables
- Deterministic match end and immutable post-match state.
- Clear winner messaging and resolution metadata in UI + API.

## Acceptance Criteria
- [x] Match ends when configured win condition is satisfied.
- [x] Winner/draw metadata is persisted and returned in match payload.
- [x] Command submissions after completion are rejected with explicit reason.
- [x] UI shows terminal state and prevents further interaction.

## Validation Plan
- Integration test for elimination and objective completion path.
- Playwright end-to-end scenario that reaches completion and verifies lockout.

## Dependencies
- Action and HP flows from `006-008`.

## Risks and Split Points
- Risk: tying objective schemas to set pieces may require format migration.
- Split option: ship elimination first, objective modes in follow-up ticket if needed.

## Documentation Impact
- update-needed

## Execution Notes
- Reused completed match `#20` (from lethal HP scenario) to validate terminal metadata and post-completion immutability.
- Verified command lockout reason is explicit and deterministic (`Match is not active`).

## Completion Notes
- Evidence logged in:
  - `/Users/jacobcolling/tactical-codex/user-test/011-win-conditions-and-match-terminal-state.md`
