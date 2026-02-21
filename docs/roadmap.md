# Tactical RPG Roadmap

## Phase 1: Foundations (Current)
- [x] Hono backend with OpenAPI docs.
- [x] SQLite schema for map and class systems.
- [x] WebSocket event bus and event feed UI.
- [x] 3D map builder (tile painting + save).

## Phase 2: Tactical State and Turn Loop
- [ ] Introduce battle sessions and initiative order.
- [ ] Add unit placement on maps.
- [ ] Implement movement range and AP consumption.
- [ ] Emit turn state events for client replay.

## Phase 3: Ability Resolution
- [ ] Implement ability targeting rules.
- [ ] Add damage/heal/status effect resolution.
- [ ] Add action log and deterministic replay support.

## Phase 4: Multiplayer Friendliness
- [ ] Add room/session ownership and invites.
- [ ] Add optimistic UI + server reconciliation.
- [ ] Add reconnect handling and event history catch-up.

## Phase 5: Content Pipeline
- [ ] Extend class roster.
- [ ] Add tile-set art pipeline.
- [ ] Add scenario objectives and win/loss conditions.
