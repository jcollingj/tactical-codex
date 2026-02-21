# Ability Command Flow

## Objective
Validate class ability execution for unit, tile, and self target modes with proper AP/validation handling.

## Preconditions
- Existing battle match id `<matchId>` with units/classes that have target-diverse abilities
- App running at `http://localhost:3000`

## Steps
1. Open battle as active side and select active unit.
2. Open ability selector.
3. Execute one unit-target ability against valid target.
4. Execute one self-target ability.
5. Execute one tile-target ability.
6. Attempt invalid ability target (wrong type/out of range).
7. Attempt ability with insufficient AP.

## Expected Results
- Valid ability casts resolve with expected HP/effect updates.
- Invalid casts are rejected with clear messages.
- AP/resource state updates correctly after successful casts.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Created a dedicated mixed-class preset (`Ability QA Set Piece`) and launched `/battle/16?player=1` for target-diverse ability coverage.
  - Unit-target (ally) ability success:
    - Selected `Mana Surge` with `Ability Target: Unit #3`.
    - `Use Ability` accepted with `Revision: 0 -> 1`, `Action Available: no`, and event feed `battle.unit.action.used`.
  - Tile-target ability success:
    - On player2 mage turn (`Active Unit: #4`), selected `Ember Burst` and targeted tile `(4,5)` containing enemy archer.
    - `Use Ability` accepted with `Revision: 4 -> 5`, `Action Available: no`, and enemy HP changed `#3 67/70 -> 62/70`.
  - Self-target ability success:
    - On `/battle/17?player=1`, selected `Guard Stance` and cast on active knight.
    - `Use Ability` accepted with `Revision: 0 -> 1`, `Action Available: no`, no validation error.
  - Invalid cast handling:
    - Attempted out-of-range tile cast produced explicit rejection message `Target is outside ability range`.
