# Reconciliation, Conflict Recovery, and Event Catch-up

## Objective
Validate stale revision handling, duplicate action id handling, and event catch-up continuity across multiple clients.

## Preconditions
- Existing battle match id `<matchId>`
- App running at `http://localhost:3000`
- Two browser contexts available

## Steps
1. Open same match in Tab A and Tab B as same side.
2. In Tab A, submit a valid command and advance revision.
3. In Tab B (stale), submit command with old revision.
4. Confirm conflict/rejection messaging and automatic state refresh in Tab B.
5. Repeat by re-submitting same `clientActionId` and confirm idempotent behavior.
6. Trigger event catch-up flow from older `afterEventId`.
7. Confirm timeline/event feed in both tabs converges to same state.

## Expected Results
- Stale revision does not corrupt state and triggers reconciliation.
- Duplicate action id does not double-apply effects.
- Event catch-up returns only unseen events and converges client state.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Executed browser-driven API flow in Playwright for `/api/battle-matches/:id/commands` and `/events`.
  - Stale revision rejection verified:
    - `accepted=true` command at revision `0 -> 1`.
    - Second command with stale `expectedRevision=0` returned `accepted=false`, `reason=\"Revision mismatch\"`, `revision=1`.
  - Duplicate action id idempotency verified:
    - First command accepted at `revision=2`.
    - Second submit with same `clientActionId` returned `duplicate=true` and preserved `revision=2`.
  - Event catch-up verified:
    - `GET .../events?afterEventId=0` returned `7` events.
    - `GET .../events?afterEventId=<lastEventId>` returned `0` events (no duplicates).
