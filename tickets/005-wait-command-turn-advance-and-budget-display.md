---
title: "005 - Wait Command, Turn Advance, and Budget Display"
status: "done"
priority: 5
owner: "agent"
user_test: "user-test/005-wait-command-turn-advance-and-budget-display.md"
user_test_status: "passed"
labels:
  - battle-ui
  - turn-system
  - commands
---

# 005 - Wait Command, Turn Advance, and Budget Display

## Goal
Implement `wait` command UX and clear turn budget displays so players can intentionally end turns and observe initiative rotation.

## User Stories
- As the active player, I can end my turn immediately using `wait`.
- As a player, I can see remaining move/action budget before ending turn.
- As both players, I can see turn rotation update immediately after `wait` resolves.

## Scope
- Add `Wait` command control for active turn.
- Show move points and action availability in HUD.
- Update active unit/side indicators after turn advance events.
- Prevent duplicate wait submissions while request is in flight.

## Out of Scope
- Weapon and ability targeting UI details.

## Technical Approach
- Wire `wait` command submission with concurrency-safe disabled state.
- Re-render from authoritative command result.
- Align budget display with `turn.movePointsRemaining` and `turn.actionAvailable`.

## Deliverables
- Working wait action and stable turn transition UI.
- Budget panel that reflects pre- and post-command state.

## Acceptance Criteria
- [x] Active player can execute wait and force immediate turn end.
- [x] After wait, active unit and active side update to next initiative entry.
- [x] Wait button is hidden/disabled when local side cannot act.
- [x] Command-in-flight state prevents accidental duplicate waits.

## Validation Plan
- Playwright flow: perform move then wait, and wait-only path.
- Assert turn indicators change and command dedupe UX holds.

## Dependencies
- `002`, `003`, and `004`.

## Risks and Split Points
- Risk: Race conditions with simultaneous polling/realtime updates.
- Mitigation: central reducer for command results introduced with `009`.

## Documentation Impact
- tight-update

## Execution Notes
- Added immediate in-flight command guard to prevent same-tick duplicate submissions from rapid clicks:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
- Applied guard across move/wait/weapon/ability submits for consistent command UX.

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/005-wait-command-turn-advance-and-budget-display.md`
- Ticket closed after implementation update + passing user-test evidence + guardrail pass.
