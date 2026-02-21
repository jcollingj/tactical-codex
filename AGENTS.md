# Tactical Codex Agent Playbook

## Mission
Build a tactical RPG using React + Three.js on the frontend and Bun + Hono + OpenAPI + SQLite + WebSockets on the backend.

## Mandatory Task Workflow
1. On startup, check `tasks/todo/` for available tasks.
2. Pick the highest-priority task (or first numbered task if equal priority).
3. Plan first before implementation:
   - Clarify goal
   - Define approach
   - Define deliverables
   - Define validation checks
4. Execute the task.
5. Validate the task (build/run checks, targeted tests if available).
6. Move completed task file from `tasks/todo/` to `tasks/done/`.
7. Update the completed task file with outcome notes (what changed, what remains).

## Task File Format
Use markdown files with this structure:

```md
# <Task Title>

## Objective
<What must be delivered>

## Plan
- Step 1
- Step 2

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2

## Execution Notes
<filled during implementation>

## Completion Notes
<filled when done>
```

## Planning and Delegation Rule
Always plan first, then break execution into concrete sub-steps and complete them in order.

## Test-Driven Development (Required)
Use TDD for all new feature work and bug fixes.

Workflow:
1. Write or update a failing test first (red).
2. Implement the minimal change to make the test pass (green).
3. Refactor while keeping tests green.
4. Add or improve coverage for edge cases and regressions.

Testing expectations:
- Prefer integration tests for API/database workflows plus focused unit tests where needed.
- Tests must assert behavior, not just status codes.
- Every completed task should include tests or an explicit reason why tests are deferred.
- User tests are documented in `user-test/*.md` with an index at `user-test/index.md`.
- User tests must be run directly by the agent using Playwright-driven browser interaction (not shelling out to test runners).

## Quality Guardrails
- Run `bun run check` before considering work complete.
- `bun run check` must run:
  - type checking
  - ESLint
  - Knip unused-code/dependency checks
  - test suite

## Learning Loop (Aggressive Logging)
This file must be actively updated with project learnings and user feedback.

Rules:
- When user feedback is given, add or update a rule in `## Learnings` immediately.
- Prefer over-documenting learnings; we can trim later.
- Capture architecture decisions, scope decisions, naming conventions, and workflow preferences.

## Learnings
- The project workflow is file-based task orchestration with `tasks/todo` and `tasks/done`.
- Planning before implementation is a hard requirement.
- Completed tasks must be moved to `tasks/done` as part of done criteria.
- This project should default to event-driven UX using a visible event feed in UI.
- Initial gameplay classes are Archer, Knight, and Mage.
- Map builder is the first major feature before broader combat implementation.
- Backend stack should include Hono, OpenAPI documentation, Bun-compatible WebSockets, and SQLite.
- API docs are exposed at `/api/openapi.json` and `/api/docs`.
- Realtime transport is a shared WebSocket endpoint at `/ws` using event envelopes (`id`, `topic`, `source`, `occurredAt`, `payload`).
- Initial map tile vocabulary is `grass`, `forest`, `water`, `mountain`, `road`.
- Starter database should auto-seed classes/abilities and at least one starter map for immediate usability.
- UI architecture should keep map editing state client-side until explicit save, then persist and broadcast.
- Save operations should broadcast `map.tiles.updated` events so other clients can refresh map state.
- TDD is now a required default process for all implementation work.
- Robust tests are required, with meaningful assertions and regression coverage.
- Local guardrail command is `bun run check` and should be run before finalizing changes.
- CI should run `bun run check` on pull requests and protected branches to enforce guardrails server-side.
- Map builder must support editing tile elevation/height, not just terrain type.
- Elevation visuals should be immediately obvious in the 3D view (height scaling + lighting/shadow depth).
- Provide a set-piece workflow for match presets: Player 1, Player 2, and a specific frozen map configuration.
- Tile editing must be fully keyboard-driven (arrow-key navigation + hotkeys for terrain and elevation).
- Shift-arrow behavior for selected tiles: `Shift+Up/Down` adjusts elevation, `Shift+Left/Right` cycles tile type.
- Add a CLI-driven image asset workflow using AI SDK with Google Gemini image generation for 3js game content.
- Image style direction can be refined in `/assets/game-style.md` per request and should support a stronger pixel-art profile when needed for consistency.
- Tile image generation can return JPEG payloads even when output filenames use `.png`; asset serving must detect image magic bytes and set the correct MIME type.
- Tile art endpoint should support multiple file extensions (`.png`, `.jpg`, `.jpeg`, `.webp`) so generated assets load without manual renaming.
- For immediate visualization, map builder should default tile visual style to generated art (`pixel`) while still allowing `flat` and `painted` switching.
- Set piece authoring must support explicit per-tile unit placement with side ownership (`Player 1` / `Player 2`) and class assignment.
- Editor UX should favor a dense, professional tool layout over spacious card spacing; prioritize compact controls and high information density.
- Current priority is battle gameplay engine design over additional map-design enhancements.
- Core turn loop must support: move + attack + wait, move + wait, and attack-only + wait.
- Attack action must support three action sources under one system: weapon, ability, and item.
- User-test workflow is required: add/update tests in `user-test/`, keep `user-test/index.md` current, and execute the test flows directly with Playwright.
- Ticket workflow should be managed from `/tickets` markdown files using frontmatter status values.
- Ticket status lifecycle is strict: `todo -> planning -> ready-to-implement -> wip -> done`.
- Planning/research should use a higher-intelligence extra-thinking model before implementation begins.
- Straightforward implementation should be delegated to a smaller model once tickets are ready.
- Tickets should remain atomic and prefer changing the minimum practical number of files.
- After each ticket, run a documentation gate: update docs only when needed, keep it minimal, and preserve a clear docs index.
- Documentation updates should emphasize durable learnings and how ticket changes fit the overall system.
- A ticket can move to `done` only after documented Playwright user tests pass (when applicable).
- Before implementation starts, add/update the ticket's user test documentation in `user-test/*.md` and keep `user-test/index.md` updated.
- In this project, "unit test" in workflow language maps to documented Playwright user-test flows.
- Enforce process boundaries in code whenever practical (not only in written process docs).
- The next playable milestone is entering battle mode directly from a set piece and completing full turn-loop gameplay in the battle UI.
- Full combat definition must explicitly cover: URL-selected player identity (for example `?player=1`), turn rotation, move/wait/action loops, weapon-vs-ability action modes, and HP loss/defeat state transitions.
- Combat planning artifacts should be decomposed extensively into `/tickets` with matching Playwright user-test scenarios for each atomic behavior.
- If `bun run check` fails at any point, fixing the failure is the immediate highest priority and must be completed before any other implementation or planning work continues.
- Playwright user testing must always be executed by the agent for the relevant `user-test/*.md` scenarios, and results must be recorded in each scenario file before a ticket is considered complete.
- "Complete" explicitly means: implementation done, `bun run check` passing, and corresponding Playwright user-test evidence documented (date, runner, status, notes) in `user-test/*.md`.
- Battle controls should prioritize keyboard-first tactical selection: press `M` to show legal movement tiles, navigate selector with arrows, `Enter` to commit movement, then show weapon range and use keyboard selection + confirmation before attacking.
