# Win Conditions and Match Terminal State

## Objective
Verify deterministic match completion, winner metadata visibility, and command lockout after terminal status.

## Preconditions
- Existing battle match id `<matchId>` close to completion or configured for quick elimination
- App running at `http://localhost:3000`

## Steps
1. Open match as acting player.
2. Execute command sequence that satisfies win condition.
3. Confirm match state transitions to completed.
4. Confirm winner and completion reason are displayed.
5. Attempt to issue `move`, `useAction`, and `wait` after completion.

## Expected Results
- Match transitions to terminal state exactly once.
- Winner metadata appears in UI/API payload.
- Post-completion commands are rejected and do not mutate state.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Verified terminal match state on `/api/battle-matches/20`:
    - `status=completed`
    - `result.winner=player1`
    - `result.reason=elimination`
    - defeated unit persisted at `HP 0/60` and `alive=false`
  - Verified post-completion lockout:
    - `POST /api/battle-matches/20/commands` with valid payload returned `accepted=false` and `reason=\"Match is not active\"`.
