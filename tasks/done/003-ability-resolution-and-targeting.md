# Ability Resolution and Targeting

## Objective
Implement deterministic combat action resolution for `weapon`, `ability`, and `item` actions with strict targeting validation and reproducible outcomes.

## Plan
- Red: Add failing integration tests for valid/invalid targets and deterministic damage/effect outcomes.
- Define action + target Zod schemas using discriminated unions:
  - action kinds: `weapon`, `ability`, `item`
  - target kinds: `unit`, `tile`, `self`
- Implement target validation rules per action definition (range, allowed target side/type, occupancy constraints).
- Implement server-side resolver pipeline:
  - stat lookup
  - damage/heal/status formula evaluation
  - AP/resource consumption
  - cooldown/charge/item quantity updates
- Persist structured combat log entries for each resolved action.
- Emit ordered combat events for started/resolved/error states.
- Green + refactor: add regression coverage for edge cases (lethal damage, zero-damage floor, invalid payloads).

## Acceptance Criteria
- [x] Archer, Knight, and Mage actions resolve server-side with no client-authored outcomes.
- [x] Weapon attacks, class abilities, and consumable items all execute through one action-resolution pipeline.
- [x] Invalid targets are rejected with explicit validation error messages.
- [x] Damage/heal/status outcomes are deterministic for the same seed and starting state.
- [x] Action execution updates unit and resource state atomically.
- [x] Combat log entries persist enough detail to replay each resolved action.
- [x] Event stream includes action initiation and final resolution payloads.

## Execution Notes
- Implemented `resolveUseAction` in `src/server/db.ts` for weapon/ability/item branches with target/range/side/cost checks.
- Added deterministic formulas for hit, damage, healing, and AP/inventory mutation inside reducer.
- Added Zod discriminated action schemas in `src/server/api.ts`.
- Added coverage for tile/self/unit targeting and invalid action kind/type constraints in DB tests.

## Completion Notes
- Completed for backend resolver and validation layer.
- Remaining work: expand ability/status effect model (cooldowns, buffs/debuffs, resistances) and expose richer effect metadata in API/UI.
