# Weapon Attack Command Flow

## Objective
Validate weapon attack `useAction` flow including target validation, HP loss, and action consumption.

## Preconditions
- Existing battle match id `<matchId>` with enemy in reachable weapon range
- App running at `http://localhost:3000`

## Steps
1. Open battle as active side.
2. Select active unit.
3. Trigger weapon attack mode.
4. Select a valid enemy target and submit attack.
5. Confirm target HP decreases and action is consumed.
6. Attempt second weapon attack in same turn.
7. Attempt invalid target case (ally or out-of-range enemy).

## Expected Results
- Valid weapon attack resolves and mutates target HP.
- Action availability is consumed after successful attack.
- Invalid targets are rejected with explicit reason.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Created fresh match `/battle/13?player=1` from set-piece Play flow.
  - Valid weapon attack path:
    - Selected `Weapon Target: Unit #4`.
    - Submitted `Weapon Attack`.
    - Verified state updates: `Revision 0 -> 1`, `#4 HP 100/100 -> 95/100`, event feed appended `battle.unit.action.used`.
    - Verified action consumption and gating: `Action Available: no` and `Weapon Attack` button disabled after success.
  - Invalid target path:
    - On `/battle/12?player=2` with active `#3`, selected `Weapon Target: Unit #1` (out of range) and submitted attack.
    - Verified rejection message: `Weapon target out of range`.
    - Verified no HP mutation on target unit (`#1` remained `100/100`).
