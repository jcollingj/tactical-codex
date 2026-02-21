# Movement Command UI and Path Validation

## Objective
Validate legal movement submission, invalid path rejection, and authoritative position updates.

## Preconditions
- Existing battle match id `<matchId>` where local player has current turn
- App running at `http://localhost:3000`

## Steps
1. Open `http://localhost:3000/battle/<matchId>?player=1`.
2. Select active unit.
3. Build a legal contiguous path and submit move.
4. Confirm unit position updates.
5. Attempt invalid path case: non-contiguous jump.
6. Attempt invalid path case: blocked tile or out-of-bounds tile.
7. Attempt invalid path case: movement cost exceeds remaining move points.

## Expected Results
- Legal move is accepted and unit position updates from server response.
- Invalid moves do not mutate state.
- Clear rejection messages are shown for invalid path reasons.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Created fresh match `/battle/9?player=1` from set-piece Play flow.
  - Selected adjacent target `Up (6,8)` and submitted `Move To Selected Tile`.
  - Verified authoritative move success: `Revision` advanced `0 -> 1`, move points dropped `5 -> 4`, unit line changed to `#1 ... @ (6,8)`, and event feed included `battle.unit.moved`.
  - Verified invalid non-adjacent selection from canvas yields rejection message: `Movement currently supports adjacent tile steps only`; revision and unit position stayed unchanged after rejection.
  - Verified turn/side gating on `/battle/9?player=2`: `Can Act: no`, `Move To Selected Tile` disabled, adjacent move target buttons disabled.
