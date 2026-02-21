# Player Side URL Identity and Turn Gating

## Objective
Validate URL-based local side identity (`?player=1` / `?player=2`) and command gating when it is not the local player's turn.

## Preconditions
- Existing battle match id available as `<matchId>`
- App running at `http://localhost:3000`

## Steps
1. Open `http://localhost:3000/battle/<matchId>?player=1`.
2. Confirm HUD indicates Player 1 local side.
3. Open second tab `http://localhost:3000/battle/<matchId>?player=2`.
4. Confirm HUD indicates Player 2 local side.
5. In the tab where it is not local side's turn, attempt to trigger any command control.
6. Open third tab `http://localhost:3000/battle/<matchId>` (no query param).
7. Confirm spectator/read-only behavior.

## Expected Results
- Query parsing maps correctly to side identity.
- Non-active local side has disabled command controls.
- No command submission occurs from blocked-turn UI.
- Missing query defaults to non-acting spectator mode.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Verified `/battle/4?player=1` shows `Local Side: Player 1` and `Can Act: yes` on opening turn.
  - Verified `/battle/4?player=2` shows `Local Side: Player 2`, `Can Act: no`, and command buttons disabled.
  - Verified `/battle/4` shows `Local Side: Spectator`, `Can Act: no`, and command buttons disabled.
