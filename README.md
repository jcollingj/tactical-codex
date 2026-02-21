# Tactical Codex

Tactical RPG foundation built with Bun + React + Three.js + Hono.

## Stack
- Frontend: React + `@react-three/fiber`
- Backend: Bun + Hono + OpenAPI
- Realtime: Bun WebSockets
- Persistence: SQLite (`bun:sqlite`)

## Run
```bash
bun install
bun dev
```

## Quality Checks
```bash
bun run check
```

This runs `typecheck`, `lint`, `knip`, and the Bun test suite.

Open:
- App: `http://localhost:3000`
- OpenAPI JSON: `http://localhost:3000/api/openapi.json`
- API Docs: `http://localhost:3000/api/docs`

## Image Asset CLI
Generate image assets for the 3js game workflow with Gemini image generation:

```bash
export GOOGLE_GENERATIVE_AI_API_KEY=your_key_here
bun run image:generate --prompt "top-down mossy ruin tile set" --out data/generated-images/ruins.png --aspect-ratio 1:1
```

Options:
- `--prompt` (required)
- `--out` output filepath (default: `data/generated-images/<prompt>-<timestamp>.png`)
- `--model` override model id (default: `gemini-3-pro-image-preview`)
- `--aspect-ratio` one of `1:1`, `2:3`, `3:2`, `3:4`, `4:3`, `4:5`, `5:4`, `9:16`, `16:9`, `21:9`

## Implemented in This Slice
- 3D tactical map builder with tile + elevation painting.
- Map creation supports default elevation/height values.
- Match set pieces can be created with Player 1, Player 2, and a frozen map snapshot.
- Tile editor supports full keyboard controls (cursor movement, terrain/elevation hotkeys, keyboard paint/save).
- Map CRUD-style endpoints for create/list/get/update-tiles.
- WebSocket event bus and live event feed in UI.
- Starter class system with Archer, Knight, Mage and seeded abilities.
- File-based task workflow under `tasks/todo` and `tasks/done`.
