# Set Piece Hotkeys: Team Toggle

## Objective
Validate keyboard-first set-piece editing for:
- `n` inserts a unit on the cursor tile
- `m` toggles selected unit side between Player 1 and Player 2

## Preconditions
- App running locally at `http://localhost:3000`
- Open `http://localhost:3000/set-piece/4/editor`
- Mode set to `Set Piece Units`

## Steps
1. Focus the page (click empty area once).
2. Ensure cursor is on a valid tile.
3. Press `n`.
4. Confirm a unit is present at cursor and selected.
5. Press `m`.
6. Confirm selected unit side toggles.
7. Press `m` again.
8. Confirm side toggles back.

## Expected Results
- A unit is inserted at cursor on `n`.
- `m` toggles selected unit side each time it is pressed.
- Selected unit remains selected after toggles.

## Last Run
- Date: 2026-02-20
- Runner: Codex (Playwright manual flow)
- Status: Failed
- Notes:
  - `n` worked: inserted an additional unit at cursor (`P1` count increased).
  - `m` did not toggle selected unit team in the UI (`P1/P2` counts unchanged after repeated presses).
