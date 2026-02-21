---
title: "006 - Weapon Attack Command Flow"
status: "done"
priority: 6
owner: "agent"
user_test: "user-test/006-weapon-attack-command-flow.md"
user_test_status: "passed"
labels:
  - battle-ui
  - combat
  - commands
---

# 006 - Weapon Attack Command Flow

## Goal
Enable weapon-based `useAction` command submission from battle UI with target selection, validation messaging, and state updates.

## User Stories
- As the active player, I can select an in-range enemy and perform a weapon attack.
- As a player, I can see when a target is invalid (out of range, wrong side, dead).
- As both players, I can see HP updates after attack resolution.

## Scope
- Weapon target picking interaction.
- Submit `useAction` with `actionKind: weapon` and target unit.
- Display resolve events/messages and updated HP.
- Disable further action once turn action is consumed.

## Out of Scope
- Ability targeting patterns (ticket `007`).

## Technical Approach
- Add targetable enemy unit highlighting.
- Encode command envelope with fresh `clientActionId` and `expectedRevision`.
- Use server response for final HP/unit state.

## Deliverables
- End-to-end weapon attack interaction in battle mode.
- Accurate action consumption indicator.

## Acceptance Criteria
- [x] Active unit can perform a legal weapon attack on enemy target.
- [x] Invalid attack attempts are rejected and surfaced to user.
- [x] Target HP changes after accepted attack and reflects server state.
- [x] `actionAvailable` becomes false after successful attack.

## Validation Plan
- Playwright test for legal attack and out-of-range rejection.
- Assert HP delta and post-action command gating.

## Dependencies
- `003`, `004`, and `005`.

## Risks and Split Points
- Risk: Weapon range preview complexity.
- Split option: first ship selectable target list, then visual range overlay refinement.

## Documentation Impact
- tight-update

## Execution Notes
- Weapon attack flow verified through existing battle command UI and API integration in:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
  - `/Users/jacobcolling/tactical-codex/src/lib/game-api.ts`
- No additional feature code changes were required during this ticket pass.

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/006-weapon-attack-command-flow.md`
- Ticket closed after passing user-test evidence and guardrail checks.
