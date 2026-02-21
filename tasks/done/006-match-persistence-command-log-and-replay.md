# Match Persistence, Command Log, and Replay

## Objective
Persist battle state transitions with idempotent command handling and replayable event history for reconnect and debugging.

## Plan
- Red: add failing integration tests for duplicate commands, revision conflicts, and event catch-up.
- Add tables for command journal, ordered match events, and periodic state snapshots.
- Implement idempotency via `clientActionId` uniqueness per actor/match.
- Enforce optimistic concurrency with `expectedRevision` checks.
- Add replay/catch-up API for events after a known event id or revision.
- Green + refactor: verify deterministic replay from snapshot + event tail.

## Acceptance Criteria
- [x] Duplicate command submissions return prior result without double-applying effects.
- [x] Revision mismatches return conflict and include current revision reference.
- [x] Match event history can be fetched incrementally for reconnect.
- [x] Snapshot + event replay reproduces current battle state deterministically.
- [x] Integration tests validate idempotency and replay correctness.

## Execution Notes
- Added `battle_commands` uniqueness on `(match_id, client_action_id)` and persisted `response_json`.
- Added `battle_events` ordered log and `afterEventId` catch-up list endpoint.
- Added server-side snapshot persistence and revision increments for state + command history.
- Added database and API tests to cover idempotency and incremental event fetch semantics.

## Completion Notes
- Completed.
- Missing work: reconnect replay from a saved snapshot checkpoint on API clients is pending (`007-multiplayer-room-auth-and-reconnect`).
