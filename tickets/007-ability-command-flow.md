---
title: "007 - Ability Command Flow"
status: "done"
priority: 7
owner: "agent"
user_test: "user-test/007-ability-command-flow.md"
user_test_status: "passed"
labels:
  - battle-ui
  - combat
  - abilities
---

# 007 - Ability Command Flow

## Goal
Enable class ability usage in battle UI across supported target types (`unit`, `tile`, `self`) with explicit validation and resolve feedback.

## User Stories
- As a player, I can choose an ability and submit it against valid targets.
- As a player, I can understand why invalid ability casts fail.
- As a tester, I can verify both damage and heal style abilities.

## Scope
- Ability list for active unit/class.
- Target-mode UX (unit/tile/self) and submit flow.
- Validate AP cost and target constraints via server response handling.
- Update unit stats/events after accepted cast.

## Out of Scope
- New ability definitions or class content expansion.

## Technical Approach
- Reuse command transport from weapon flow.
- Add ability selector state and target resolver logic per ability target type.
- Show command result and timeline entries for casts.

## Deliverables
- Class ability command path for existing starter classes.
- Clear in-UI errors on invalid casts.

## Acceptance Criteria
- [x] Unit-target ability can be cast on valid target.
- [x] Tile-target ability can be cast with valid coordinates.
- [x] Self-target ability can be cast only on active unit.
- [x] AP/resource invalid cases are clearly rejected and displayed.

## Validation Plan
- Playwright scenarios for each target type and one invalid case per type.
- Assert AP and HP outcomes update from authoritative response.

## Dependencies
- `003`, `005`, and `006` (shared action framework).

## Risks and Split Points
- Risk: Ability UX complexity due to mixed target semantics.
- Split option: deliver unit/self first, tile-target second if needed.

## Documentation Impact
- tight-update

## Execution Notes
- Fixed ability targeting compatibility across frontend + API contract:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
    - Added ally-target ability unit picker.
    - Corrected ability payload target types (`enemy`/`ally`/`self`/`tile`).
    - Included `targetUnitId` for self-target ability actions.
  - `/Users/jacobcolling/tactical-codex/src/shared/game-types.ts`
    - Updated `BattleAbilityAction.targetType` union to match server semantics.
  - `/Users/jacobcolling/tactical-codex/src/server/api.ts`
    - Updated `BattleAbilityActionSchema.targetType` enum for request validation.
  - `/Users/jacobcolling/tactical-codex/src/server/db.test.ts`
    - Updated ability invalid-target-type test payload for new target enum values.

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/007-ability-command-flow.md`
- Ticket closed after implementation updates, user-test pass evidence, and guardrail checks.
