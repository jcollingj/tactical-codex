# Inventory, Equipment, and Item Actions

## Objective
Add inventory and equipment state so units can use item actions in battle with server-authoritative quantity and usage rules.

## Plan
- Red: add failing tests for consumable use, quantity decrement, and invalid-use rejection.
- Add data model for item definitions, unit inventory slots, and equipped weapon records.
- Define item action schemas and validation rules (target constraints, range, usage conditions).
- Implement server-side item resolution in the unified action pipeline.
- Add API/read models to inspect loadouts and inventory state.
- Green + refactor: add edge-case coverage for empty inventory, cooldown conflicts, and dead-unit usage attempts.

## Acceptance Criteria
- [x] Units can use consumable items as `useAction` commands.
- [x] Item quantities decrement atomically on successful use.
- [x] Invalid item uses (no charges, wrong target, wrong turn) are rejected.
- [x] Equipped weapon data is available for weapon-based attacks.
- [x] Tests verify item and equipment behavior under concurrent command submissions.

## Execution Notes
- Added item/action branching in `resolveUseAction` with potion heal and inventory decrement.
- Initialized per-unit inventory in snapshot build from set-piece deployment.
- Added inventory depletion and action validation test coverage in `src/server/db.test.ts`.

## Completion Notes
- Completed for basic consumable/equipment action path.
- Remaining work: full loadout/equipment model with swap/equip commands and multi-item constraints.
