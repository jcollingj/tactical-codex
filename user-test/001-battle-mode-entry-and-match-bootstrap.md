# Battle Mode Entry and Match Bootstrap

## Objective
Verify that a player can launch battle mode from a set piece and land on a valid battle route with loaded match state.

## Preconditions
- App running at `http://localhost:3000`
- At least one set piece exists with valid map and unit placements

## Steps
1. Open `http://localhost:3000/set-pieces`.
2. Click `Play` on an existing set piece.
3. Confirm navigation to `/battle/:matchId`.
4. Confirm battle screen renders map and units.
5. Repeat from set-piece editor page `.../set-piece/:id/editor` using `Play` action.
6. Attempt to open `/battle/999999999` (or another invalid id) directly.

## Expected Results
- `Play` creates a match and routes to battle page.
- Battle page loads without manual API interaction.
- Invalid match id path shows clear error/not-found state.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Verified `Play` from `/set-pieces` created a match and navigated to `/battle/2?player=1`.
  - Verified `Play Current Set Piece` from `/set-piece/4/editor` created a match and navigated to `/battle/3?player=1`.
  - Verified direct invalid URL `/battle/999999999` shows `Match not found`.
