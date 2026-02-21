---
title: "008 - HP, Damage, Defeat, and Unit State Visuals"
status: "done"
priority: 8
owner: "agent"
user_test: "user-test/008-hp-damage-defeat-and-unit-state-visuals.md"
user_test_status: "passed"
labels:
  - battle-ui
  - combat
  - feedback
---

# 008 - HP, Damage, Defeat, and Unit State Visuals

## Goal
Make combat outcomes obvious by rendering HP changes, defeat states, and command restrictions for defeated units.

## User Stories
- As a player, I can clearly see HP before and after combat actions.
- As a player, I can identify defeated units immediately.
- As a player, defeated units no longer appear as actionable actors.

## Scope
- HP bars/labels in board and/or roster HUD.
- Visual treatment for defeated units (faded, marker, hidden from action controls).
- Event-feed entries for damage/heal/defeat outcomes.
- Verify initiative handling skips defeated units in UI view.

## Out of Scope
- Advanced combat animations and cinematic effects.

## Technical Approach
- Bind render state directly to authoritative unit `hp` and `alive` fields.
- Gate command target/action options when unit is defeated.
- Surface defeat-related events from response/event stream.

## Deliverables
- Consistent HP and defeat display across board and HUD.
- Defeated units prevented from participating in command flow.

## Acceptance Criteria
- [x] HP values update immediately after command resolution.
- [x] Defeated units have explicit visual state and are non-actionable.
- [x] Unit defeat events are visible in timeline/event feed.
- [x] Turn UI does not prompt actions for defeated active-unit candidates.

## Validation Plan
- Playwright test drives lethal and non-lethal hits and verifies UI transitions.
- Assert defeated unit is excluded from command controls.

## Dependencies
- `006` and `007` for action-driven HP deltas.

## Risks and Split Points
- Risk: Inconsistent board vs HUD HP values.
- Mitigation: single formatted HP selector shared by both render surfaces.

## Documentation Impact
- tight-update

## Execution Notes
- Verified live UI behavior on `/battle/20?player=1` using `Defeat QA Set Piece`.
- Confirmed non-lethal HP delta (60 -> 45) after legal weapon action.
- Confirmed lethal transition to `HP 0/60` with `battle.unit.defeated` visible in Event Feed.
- Confirmed defeated styling in Units roster (`line-through`) and non-actionable controls in terminal state.

## Completion Notes
- Playwright run evidence recorded in:
  - `/Users/jacobcolling/tactical-codex/user-test/008-hp-damage-defeat-and-unit-state-visuals.md`
- Ticket closed after user-test pass and full guardrail check pass.
