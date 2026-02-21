---
title: "009 - Reconciliation, Conflict Recovery, and Event Catch-up"
status: "done"
priority: 9
owner: "agent"
user_test: "user-test/009-reconciliation-conflict-recovery-and-event-catchup.md"
user_test_status: "passed"
labels:
  - battle-ui
  - multiplayer
  - sync
---

# 009 - Reconciliation, Conflict Recovery, and Event Catch-up

## Goal
Ensure battle UI remains consistent under stale revisions, duplicate submissions, and delayed events by reconciling to server-authoritative state.

## User Stories
- As a player, I do not get stuck in desynced state after command conflicts.
- As a player, I can recover from stale tabs without full match recreation.
- As a tester, I can force revision conflicts and observe deterministic recovery.

## Scope
- Always include `expectedRevision` and unique `clientActionId`.
- Handle `accepted=false` and conflict-style responses with refetch/catch-up.
- Event catch-up with `GET /api/battle-matches/{matchId}/events?afterEventId=...`.
- Timeline/event feed rendering for move/action/turn/start/end outcomes.

## Out of Scope
- Room-level auth and reconnect handshake protocol (ticket `010`).

## Technical Approach
- Add centralized battle reducer/hook for command + event application.
- Track `lastEventId` in client and request incremental catch-up.
- On conflict, refetch match state then replay recent events for continuity.

## Deliverables
- Stable reconcile loop for stale or conflicting state.
- Human-readable event timeline.

## Acceptance Criteria
- [x] Revision mismatch conflict triggers automatic state refresh.
- [x] Duplicate command responses do not double-apply local state.
- [x] Event catch-up appends only unseen events after `afterEventId`.
- [x] Timeline includes turn start/end and action resolution entries.

## Validation Plan
- Playwright two-tab scenario with intentional stale command submissions.
- Assert recovered state equality across both tabs after reconciliation.

## Dependencies
- `001` through `008`.

## Risks and Split Points
- Risk: reducer complexity mixing HTTP responses and socket/poll events.
- Split option: isolate timeline rendering into separate presentation ticket if needed.

## Documentation Impact
- tight-update

## Execution Notes
- Validated stale revision rejection, duplicate `clientActionId` idempotency, and event catch-up behavior via Playwright-driven browser API interactions.
- Confirmed turn lifecycle events are present in catch-up responses (`battle.turn.started`, `battle.turn.ended`).

## Completion Notes
- Evidence logged in:
  - `/Users/jacobcolling/tactical-codex/user-test/009-reconciliation-conflict-recovery-and-event-catchup.md`
