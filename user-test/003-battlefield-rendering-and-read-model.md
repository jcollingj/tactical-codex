# Battlefield Rendering and Read Model

## Objective
Verify that battle page renders authoritative read state: map, unit positions, HP, and turn HUD.

## Preconditions
- Existing battle match id `<matchId>`
- App running at `http://localhost:3000`

## Steps
1. Open `http://localhost:3000/battle/<matchId>?player=1`.
2. Confirm map renders with expected dimensions/tiles.
3. Confirm units are visible with side distinction.
4. Confirm HP for each unit is visible in board or roster HUD.
5. Confirm active unit is visibly highlighted.
6. Refresh browser.
7. Confirm state remains coherent and deterministic post-refresh.

## Expected Results
- Tactical board and unit read model render from server state.
- Active unit and turn metadata are clearly visible.
- Refresh recovers same authoritative state.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Created a fresh match from `/set-pieces` Play action and validated `/battle/5?player=1`.
  - Confirmed full map render uses canvas (`canvasCount: 1`) and unit roster displayed 5 HP lines.
  - Confirmed turn HUD fields rendered: Local Side, Status, Revision, Round, Active Unit, Move Points, Action Available, Can Act.
  - Confirmed active unit visibility through active unit HUD + selected marker on board.
  - Reloaded route and confirmed deterministic state remained coherent (`Revision: 0`, `Round: 1`, `Active Unit: #1`).
