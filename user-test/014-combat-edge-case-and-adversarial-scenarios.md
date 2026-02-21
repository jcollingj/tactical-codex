# Combat Edge-Case and Adversarial Scenarios

## Objective
Exercise high-risk edge cases not fully covered by baseline happy-path scenarios.

## Preconditions
- App running locally
- At least one active match id `<matchId>` and optional second client tab

## Ownership Map
- Identity normalization and turn gating: ticket `002`
- Command submission and path/action validation: tickets `004`, `005`, `006`, `007`
- HP/defeat/terminal lifecycle integrity: tickets `008`, `011`
- Reconciliation/reconnect/room behavior: tickets `009`, `010`
- Abuse protections and diagnostics: ticket `012`

## Scenario Set A: URL Identity Edge Cases
1. Open `/battle/<matchId>?player=0`.
2. Open `/battle/<matchId>?player=foo`.
3. Open `/battle/<matchId>?player=PLAYER1`.
4. Open `/battle/<matchId>`.

Expected:
- Invalid values resolve to spectator/read-only mode.
- Supported values normalize safely without runtime errors.
- Commands remain disabled unless side is valid and active.

## Scenario Set B: Command Abuse
1. Double-click `Move` submit rapidly on same path.
2. Double-click `Wait` submit rapidly.
3. Re-send same action with same `clientActionId`.
4. Spam rapid command attempts from non-active side.

Expected:
- No duplicate state mutation.
- Idempotent responses where applicable.
- Non-active-side attempts remain blocked.
- Rate limit eventually returns protective rejection behavior.

## Scenario Set C: State Integrity
1. Attempt action targeting already defeated unit.
2. Attempt move with empty path.
3. Attempt ability with missing required target payload.
4. Attempt action after local unit is defeated.

Expected:
- Commands rejected with explicit reason.
- State remains unchanged on invalid submissions.
- No local UI desync after rejection (HUD + units + revision remain coherent).

## Scenario Set D: Recovery and Race Conditions
1. Disconnect tab mid-turn and reconnect.
2. Keep stale tab idle while active tab advances 3+ commands.
3. Submit stale command from old tab.
4. Refresh page exactly after terminal completion event.

Expected:
- Catch-up restores canonical state.
- Conflict response triggers reconciliation.
- Post-completion state remains immutable.

## Scenario Set E: Terminal and Authorization Edges
1. Complete a match and then attempt `move`.
2. Complete a match and then attempt `useAction`.
3. Complete a match and then attempt `wait`.
4. Attempt command with mismatched `x-player-side` and `actorSide`.
5. Attempt command without `x-player-side`.

Expected:
- All post-terminal commands are rejected with non-mutating response.
- Header/auth mismatches are rejected with explicit auth errors.
- No hidden side effects are recorded in event stream after rejection.

## Pass Criteria
- All scenario sets produce expected outcomes exactly.
- Any failure includes owning ticket and reproduction steps before merge.

## Last Run
- Date: Not run yet
- Runner: Pending
- Status: Pending
