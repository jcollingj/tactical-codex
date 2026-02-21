# Multiplayer Room Auth and Reconnect

## Objective
Scope realtime traffic to match rooms with authenticated player identity, authorization checks, and robust reconnect behavior.

## Plan
- Red: add failing websocket and API tests for unauthorized access and reconnect flows.
- Add match membership model and server-side authorization checks for commands/events.
- Move from global broadcast to room-scoped websocket channels.
- Implement reconnect handshake with last-seen event id and catch-up delivery.
- Add presence events for join/leave/reconnect transitions.
- Green + refactor: harden against spoofed player identity and invalid room subscriptions.

## Acceptance Criteria
- [ ] Players can only subscribe to and act within matches they belong to.
- [ ] Websocket broadcasts are room-scoped, not global.
- [ ] Reconnecting clients recover missed events without full match reset.
- [ ] Unauthorized command attempts are rejected and audited.
- [ ] Tests cover reconnect during active turns and command replay after reconnect.

## Execution Notes

## Completion Notes
