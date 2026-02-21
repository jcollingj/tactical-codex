# Room-Scoped Realtime Auth and Reconnect

## Objective
Validate room isolation, unauthorized command rejection, and reconnect replay behavior.

## Preconditions
- Two match ids available: `<matchA>` and `<matchB>`
- App running at `http://localhost:3000`
- Two browser contexts and network toggle capability

## Steps
1. Connect client A to `<matchA>` and client B to `<matchB>`.
2. Emit commands/events in `<matchA>`.
3. Confirm client B does not receive `<matchA>` events.
4. Attempt unauthorized command submit (wrong side or non-member).
5. Confirm command is rejected and state unchanged.
6. Disconnect client A during active match, then reconnect with last seen event marker.
7. Confirm missed events replay and state continuity without full reset.

## Expected Results
- Realtime events are room-scoped.
- Unauthorized actions are blocked.
- Reconnect catch-up restores missed updates deterministically.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Created matches `25` and `26` and opened websocket subscriptions per match room.
  - Room scope verified:
    - Subscription A received room events for match A (`aRoomEvents=1`).
    - Subscription B received room events for match B only (`bRoomEvents=1`), no cross-room spill observed.
  - Auth rejection verified with mismatched header vs actor side:
    - `x-player-side=player1` + `actorSide=player2` returned `403` and message `actorSide does not match authenticated side`.
  - Reconnect catch-up verified:
    - Re-subscribing with `lastSeenEventId=262` replayed `6` missed room events.
    - Presence topic observed on reconnect (`battle.presence.joined`).
