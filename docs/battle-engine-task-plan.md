# Battle Engine Task Plan

This document maps the implementation order for the battle engine backlog in `tasks/todo/`.

## Current State (Completed)
- `tasks/done/002-battle-session-turn-loop.md`
- `tasks/done/003-ability-resolution-and-targeting.md`
- `tasks/done/004-movement-rules-pathfinding-and-terrain-costs.md`
- `tasks/done/005-inventory-equipment-and-item-actions.md`
- `tasks/done/006-match-persistence-command-log-and-replay.md`

## Remaining Ordered Task List
1. `tasks/todo/007-multiplayer-room-auth-and-reconnect.md`
2. `tasks/todo/008-battle-ui-command-flow-and-reconciliation.md`
3. `tasks/todo/009-win-conditions-and-match-lifecycle.md`
4. `tasks/todo/010-observability-load-tests-and-cheat-guards.md`

## Dependency Notes
- `007` must land before multiplayer-safe battle UI so traffic is room-scoped and reconnect-safe.
- `008` is the battle-mode entry milestone and depends on stable command APIs from `002-006` and room semantics from `007`.
- `009` depends on the live UI loop from `008` and closes gameplay with deterministic match completion.
- `010` runs after core loop is playable to harden reliability, anti-cheat protections, and load behavior.

## Milestones
- Milestone A: Enter battle mode from a set piece and play turns (`007` + `008`).
- Milestone B: Complete match lifecycle and outcomes (`009`).
- Milestone C: Production hardening (`010`).
