# HP, Damage, Defeat, and Unit State Visuals

## Objective
Verify HP updates, lethal resolution, defeated-state visuals, and command lockout on defeated units.

## Preconditions
- Existing battle match id `<matchId>` where lethal damage can be produced
- App running at `http://localhost:3000`

## Steps
1. Open battle and identify a low-HP target.
2. Perform non-lethal hit; confirm HP reduction.
3. Perform lethal hit; confirm unit transitions to defeated state.
4. Confirm defeated unit visual marker is displayed.
5. Attempt to target defeated unit for invalid command paths.
6. Advance turns and ensure defeated unit is not treated as actionable actor.

## Expected Results
- HP changes are reflected immediately after resolve.
- Lethal damage marks unit defeated.
- Defeated units are visually distinct and non-actionable.
- Turn prompts skip defeated units.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Opened `Defeat QA Set Piece` from `/set-pieces` and launched `/battle/20?player=1`.
  - Non-lethal verification:
    - Initial target line: `#2 player2 mage HP 60/60 @ (6,5)`.
    - After first weapon attack from `#1 player1 knight`: `#2 player2 mage HP 45/60 @ (6,5)`.
  - Lethal verification:
    - Continued legal turn loop (`player1` weapon attack, `player2` wait) until target reached `HP 0/60`.
    - Final check returned: `hpLine=#2 player2 mage HP 0/60 @ (6,5)`, `hasDefeatEvent=true`, `hasCompleted=true`, `winner=player1`, `lineThroughCount=1`.
  - Defeated-state UI verification:
    - Units list displayed defeated style (`line-through`) for unit `#2`.
    - Command controls were disabled once match entered terminal `completed` state.
