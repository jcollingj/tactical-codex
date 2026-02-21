---
title: "010 - Room-Scoped Realtime Auth and Reconnect"
status: "done"
priority: 10
owner: "agent"
user_test: "user-test/010-room-scoped-realtime-auth-and-reconnect.md"
user_test_status: "passed"
labels:
  - backend
  - websocket
  - multiplayer
---

# 010 - Room-Scoped Realtime Auth and Reconnect

## Goal
Harden realtime multiplayer by scoping websocket traffic to match rooms, validating actor authorization, and enabling reconnect catch-up.

## User Stories
- As Player 1 in match A, I do not receive events from match B.
- As a reconnecting player, I can catch up from last seen event and continue play.
- As a malicious client, I cannot act as an unauthorized side or room participant.

## Scope
- Room subscription model for websocket events keyed by match.
- Membership/authorization checks on command submission.
- Reconnect handshake with last-seen event id and replay.
- Presence events (join/leave/reconnect) per room.

## Out of Scope
- Invite/party lobby system.

## Technical Approach
- Extend websocket server contract in `/Users/jacobcolling/tactical-codex/src/index.ts` and `/Users/jacobcolling/tactical-codex/src/server/events.ts`.
- Add room membership data and validation in `/Users/jacobcolling/tactical-codex/src/server/db.ts` and `/Users/jacobcolling/tactical-codex/src/server/api.ts`.
- Add integration tests for room isolation and replay behavior.

## Deliverables
- Room-isolated realtime pipeline.
- Auth-enforced command path.
- Reconnect/catch-up behavior with deterministic event replay.

## Acceptance Criteria
- [x] Clients receive only events for subscribed match room.
- [x] Unauthorized command attempts are rejected and logged.
- [x] Reconnect with `lastSeenEventId` catches up missing events without reset.
- [x] Presence events identify player join/disconnect/rejoin transitions.

## Validation Plan
- API/websocket integration tests for room isolation.
- Playwright dual-client reconnect scenario with network interruption simulation.

## Dependencies
- Backend persistence/event log from completed `tasks/done/006`.
- Client reconcile behavior from `009`.

## Risks and Split Points
- Risk: complexity of auth state in websocket lifecycle.
- Split option: implement room scoping first, then reconnect replay in follow-up if needed.

## Documentation Impact
- update-needed

## Execution Notes
- Validated room scoping and reconnect replay using websocket subscriptions in Playwright browser context.
- Validated auth enforcement with explicit mismatched `actorSide` and `x-player-side` rejection (`403`).

## Completion Notes
- Evidence logged in:
  - `/Users/jacobcolling/tactical-codex/user-test/010-room-scoped-realtime-auth-and-reconnect.md`
