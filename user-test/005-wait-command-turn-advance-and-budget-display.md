# Wait Command, Turn Advance, and Budget Display

## Objective
Verify wait behavior, budget visibility, and deterministic turn rotation after wait resolution.

## Preconditions
- Existing battle match id `<matchId>`
- App running at `http://localhost:3000`

## Steps
1. Open battle as acting player.
2. Confirm HUD displays move points and action availability.
3. Execute `wait` immediately.
4. Confirm active turn rotates to next unit/side.
5. On non-active side tab, confirm controls become disabled.
6. Return to acting side tab on next turn and perform `move` then `wait`.

## Expected Results
- Wait ends turn immediately.
- Turn metadata updates consistently.
- Budget display reflects current turn values.
- Duplicate wait submission is prevented while request is in flight.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Created fresh match `/battle/11?player=1` from set-piece Play flow.
  - Verified initial budget visibility in HUD: `Move Points: 5`, `Action Available: yes`, `Can Act: yes`.
  - Executed immediate `wait` and confirmed turn rotation to next initiative entry:
    - `Revision: 0 -> 1`
    - `Active Unit: #1 (player1) -> #2 (player1)`
  - Verified non-active side behavior on `/battle/11?player=2`:
    - `Can Act: no`
    - `Wait` disabled
    - `Move To Selected Tile` disabled
  - Verified move-then-wait path:
    - After move: `Revision: 2`, `Move Points: 4`, still active `#2`
    - After wait: `Revision: 3`, active rotated to `#3 (player2)`, local `Can Act: no`
  - Verified duplicate wait prevention while command is in-flight:
    - instrumented rapid double-click produced a single command request (`commandCount: 1`).
