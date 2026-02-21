# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun dev                    # Start dev server with HMR (localhost:3000)
bun run check              # Full quality gate: typecheck + lint + knip + test
bun test                   # Run unit tests only
bun test --preload ./test/setup.ts src/server/db.test.ts  # Run a single test file
bun run typecheck          # TypeScript type checking
bun run lint               # ESLint
bun run knip               # Unused code/dependency detection
bun run build              # Production build
bun run image:generate --prompt "..." --out data/generated-images/file.png  # Gemini image gen
bun run image:generate-tiles  # Generate tile texture sets
```

`bun run check` must pass before any work is considered complete. If it fails, fix it immediately before continuing.

## Bun-First Runtime

Default to Bun for everything. Do not use Node.js, npm, pnpm, vite, express, or dotenv.

- `Bun.serve()` for HTTP + WebSocket server (not express)
- `bun:sqlite` for SQLite (not better-sqlite3)
- `Bun.file` over `node:fs` readFile/writeFile
- `Bun.$\`cmd\`` instead of execa
- HTML imports with `Bun.serve()` for frontend bundling (not vite)
- Bun auto-loads `.env`

## Architecture

**Tactical RPG** with React + Three.js frontend and Bun + Hono + SQLite backend.

### Backend (`src/server/`)
- `api.ts` — Hono routes with `@hono/zod-openapi`. All endpoints return Zod-validated responses. OpenAPI spec at `/api/openapi.json`, Swagger UI at `/api/docs`.
- `db.ts` — SQLite database layer. Contains schema, seed data, and all business logic (battle command resolution, damage calculation, turn management). This is the largest file (~2500 lines) and the source of truth for game rules.
- `events.ts` — WebSocket event bus with per-match room subscriptions. Handles presence, event sequencing, and scoped broadcast.

### Frontend (`src/pages/`, `src/components/`)
- `SetPiecesPage.tsx` — List set pieces, launch battles
- `SetPieceEditorPage.tsx` — Map terrain painting + unit placement (dual-mode: "terrain" / "set-piece-units")
- `BattlePage.tsx` — Active battle UI with keyboard-driven mode transitions (idle → move-select → attack-select → attack-confirm)
- `components/game/MapCanvas.tsx` — Three.js isometric 3D map renderer (elevation, textures, overlays, unit badges)

### Shared (`src/shared/`)
- `game-types.ts` — TypeScript interfaces shared between client and server. Battle commands use discriminated unions (`BattleMoveCommand | BattleUseActionCommand | BattleWaitCommand`).

### Client Library (`src/lib/`)
- `game-api.ts` — Fetch-based API client
- `editor-hotkeys.ts` — Keyboard input parsing for map editor
- `battle-navigation.ts` — BFS pathfinding, terrain cost calculation, range queries

### Entry Points
- `src/index.ts` — Bun HTTP server with WebSocket upgrade, serves `src/index.html`
- `src/index.html` → `src/frontend.tsx` → `src/App.tsx` (React Router v7)

### Path Alias
`@/*` maps to `./src/*` (configured in tsconfig.json).

## Database

SQLite at `data/tactical-rpg.sqlite`. Key tables: `maps`, `map_tiles`, `match_set_pieces`, `classes`, `abilities`, `battle_matches`, `battle_commands`, `battle_events`. Auto-seeds classes (Archer, Knight, Mage) and abilities on startup.

Battle state uses optimistic locking via a `revision` counter on `battle_matches`. Commands are deduplicated by `client_action_id` in `battle_commands`.

## WebSocket Protocol

Single endpoint at `/ws?playerId={optional}`. Clients subscribe to match rooms via `battle.subscribe` messages with `lastSeenEventId` for catch-up delivery. Events use envelope format: `{id, topic, source, occurredAt, payload}`.

## Task Management System

File-based task orchestration in `tasks/`:
- `tasks/todo/` — Pending tasks, numbered sequentially (e.g., `007-multiplayer-room-auth-and-reconnect.md`)
- `tasks/done/` — Completed tasks, moved from `todo/` on completion

Each task file follows a standard format: Objective, Plan (TDD red/green/refactor steps), Acceptance Criteria (checkboxes), Execution Notes, Completion Notes. Pick the lowest-numbered available task. When completing a task, move the file to `tasks/done/` and fill in Completion Notes.

See `AGENTS.md` for the full agent workflow, TDD requirements, and learning loop.

## User Testing

Playwright-based user tests in `user-test/*.md` with index at `user-test/index.md`. These are manual browser-driven test flows executed directly by the agent using Playwright — not shell-based test runners. Test evidence (date, status, notes) is recorded in each scenario file.

## Tile Map Editor Design

- Keyboard-first: every core edit action must have a keyboard path before mouse-only affordances
- Arrow keys for cursor movement, 1-5/G/F/W/R for tile types, Shift+arrows for elevation/type cycling
- Selected character + selector indicator must move in unison
- Allow movement onto occupied tiles (visual overlap OK, selected unit renders above)

## Frontend Conventions

- HTML imports with `Bun.serve()` for React bundling (no vite)
- Shadcn UI components in `src/components/ui/` — never add color unless requested
- Tailwind CSS via `bun-plugin-tailwind`
- Three.js rendering via `@react-three/fiber` and `@react-three/drei`

## Battle System Design

- All game logic is server-side and deterministic (no client-authored outcomes)
- Three command types: move, useAction (weapon/ability/item), wait
- Turn loop: move + attack + wait, move + wait, or attack-only + wait
- Keyboard-first battle controls: M for movement, arrows to navigate, Enter to commit
- Terrain costs: grass=1, road=1, forest=2, mountain=3, water=impassable
