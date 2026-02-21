---
title: "002 - Player Side URL Identity and Turn Gating"
status: "done"
priority: 2
owner: "agent"
user_test: "user-test/002-player-side-url-identity-and-turn-gating.md"
user_test_status: "passed"
labels:
  - battle-ui
  - auth
  - turn-system
---

# 002 - Player Side URL Identity and Turn Gating

## Goal
Use URL query identity (`?player=1` or `?player=2`) to determine local side and enforce turn-aware UI command gating.

## User Stories
- As a player, I can open the same match as Player 1 with `?player=1` or Player 2 with `?player=2`.
- As a spectator/tester, I can open without query and observe read-only behavior.
- As a player, I cannot send commands when it is not my side's turn.

## Scope
- Parse and normalize player identity query values (`1`, `2`, `player1`, `player2`).
- Display local side context in battle HUD.
- Disable command controls when not local side's turn.
- Prevent command submit calls when controls are disabled.

## Out of Scope
- Server-grade authentication/authorization (handled in ticket `010`).

## Technical Approach
- Add a small URL identity utility in `/Users/jacobcolling/tactical-codex/src/lib`.
- Integrate with battle page state selector for active unit side.
- Enforce guard at both UI-control and submit-handler layers.

## Deliverables
- Local side determination from URL query param.
- Battle HUD displays side and turn ownership state.
- Command pathway rejects local out-of-turn attempts before network call.

## Acceptance Criteria
- [x] `?player=1` resolves to `player1`; `?player=2` resolves to `player2`.
- [x] Invalid/missing query defaults to read-only spectator mode.
- [x] Command buttons are disabled when active unit side != local side.
- [x] Submit handlers do not call API when local side cannot act.

## Validation Plan
- Playwright checks across three tabs: player1, player2, spectator.
- Assert no network command request in blocked-turn scenario.

## Dependencies
- `001` for route and battle page shell.

## Risks and Split Points
- Risk: URL manipulation spoofing if trusted server-side.
- Mitigation dependency: `010` enforces server authorization checks.

## Documentation Impact
- tight-update

## Execution Notes
- URL-side parsing and spectator fallback implemented in:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
- Turn-gated command enablement implemented in:
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
- Command requests continue to enforce side identity via request headers in:
  - `/Users/jacobcolling/tactical-codex/src/lib/game-api.ts`
  - `/Users/jacobcolling/tactical-codex/src/server/api.ts`

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/002-player-side-url-identity-and-turn-gating.md`
- Ticket closed after UI/transport enforcement and user-test verification.
