# Map Builder Foundation

## Objective
Ship a first vertical slice for tactical RPG development: map builder UI + backend API + realtime event flow.

## Plan
- Add backend foundation (Hono, OpenAPI, SQLite, WebSocket event bus).
- Add map builder frontend in React + Three.js.
- Add class/ability baseline data for Archer, Knight, Mage.
- Document architecture and roadmap.

## Acceptance Criteria
- [x] Maps can be created and loaded.
- [x] Tiles can be painted and saved.
- [x] Realtime events are visible in UI.
- [x] OpenAPI docs are exposed.
- [x] Starter classes and abilities are available by API.

## Execution Notes
Implemented backend routes under `/api/*`, websocket endpoint at `/ws`, SQLite schema and seed data, and Three.js map builder UI with tile paint controls.

## Completion Notes
Initial foundation complete. Next tasks should focus on battle-session state, turn order, and multiplayer room semantics.
