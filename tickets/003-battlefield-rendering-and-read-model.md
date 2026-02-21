---
title: "003 - Battlefield Rendering and Read Model"
status: "done"
priority: 3
owner: "agent"
user_test: "user-test/003-battlefield-rendering-and-read-model.md"
user_test_status: "passed"
labels:
  - battle-ui
  - rendering
  - state
---

# 003 - Battlefield Rendering and Read Model

## Goal
Render authoritative battle state (map, units, turn info) in battle mode so players can understand current tactical context before issuing commands.

## User Stories
- As a player, I can see unit positions, sides, and HP values.
- As a player, I can identify active unit and round/turn indicators.
- As a tester, I can refresh the route and recover current server state.

## Scope
- Fetch `GET /api/battle-matches/{matchId}` on battle page load.
- Render map and units with side-specific markers.
- Render compact turn HUD (active unit, side, round, revision, action/move availability).
- Support manual refresh/reload with deterministic state.

## Out of Scope
- Command interactions and target selection logic (tickets `004-007`).

## Technical Approach
- Reuse map canvas rendering component patterns where practical.
- Build a battle state view-model mapping in battle page/hook.
- Keep authoritative state from server as source of truth.

## Deliverables
- Functional read-only battle screen with tactical context.
- Visible state summary for debugging and user trust.

## Acceptance Criteria
- [x] Battle page loads state by `matchId` and renders units with positions.
- [x] Active unit is visually distinct from non-active units.
- [x] HP for each unit is visible in at least one stable UI location.
- [x] Refreshing the page preserves coherent state representation.

## Validation Plan
- Playwright scenario opens battle page and verifies render of map, units, HUD, and active marker.
- Snapshot-style assertion on critical HUD fields.

## Dependencies
- `001` for route and bootstrap.

## Risks and Split Points
- Risk: Visual clutter in dense maps.
- Split option: extract HUD and board into separate tickets if UI scope inflates.

## Documentation Impact
- tight-update

## Execution Notes
- Verified current implementation renders authoritative battle read model in:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
  - `/Users/jacobcolling/tactical-codex/src/components/game/MapCanvas.tsx`
- No additional feature code changes were needed for this ticket during this pass.

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/003-battlefield-rendering-and-read-model.md`
- Ticket closed after user-test pass evidence and guardrail check.
