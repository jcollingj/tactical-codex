# Tactical RPG Architecture

## Stack
- Frontend: React + Three.js (`@react-three/fiber`) for tactical map interaction.
- Backend: Bun server with Hono API routes.
- API Contract: OpenAPI generated from route schemas.
- Realtime: Bun WebSocket server with broadcast event bus.
- Persistence: SQLite via `bun:sqlite`.

## Core Systems

### 1. Map Builder (Phase 1)
- Create and load tactical maps.
- Paint tile types on a 2D tactical grid rendered in 3D.
- Save tile updates via REST.
- Broadcast updates via WebSocket event stream.

### 2. Event Bus
- A shared event envelope is emitted for all major state changes.
- UI subscribes to events and renders a live event feed.
- This is the baseline for later turn/combat animations and multiplayer sync.
- Event envelope shape is stable (`id`, `topic`, `source`, `occurredAt`, `payload`) to stay compatible with external orchestrators and XOD-style event consumers.

### 3. Gameplay Data
- Starter classes: Archer, Knight, Mage.
- Each class owns starter abilities with range/AP metadata.
- Ability metadata is persisted in SQLite and exposed by API.

## API Surface (Initial)
- `GET /api/health`
- `GET /api/maps`
- `GET /api/maps/{mapId}`
- `POST /api/maps`
- `PUT /api/maps/{mapId}/tiles`
- `GET /api/classes`
- `POST /api/events`
- `GET /api/openapi.json`
- `GET /api/docs`

## Realtime Surface
- `GET /ws` upgrades to WebSocket.
- Server broadcasts events like:
  - `system.connected`
  - `map.created`
  - `map.tiles.updated`
  - `system.disconnected`

## Data Model (SQLite)
- `maps` - map metadata (name, width, height, timestamps)
- `map_tiles` - tile coordinates and terrain info per map
- `classes` - base class stats
- `abilities` - class-linked ability definitions
