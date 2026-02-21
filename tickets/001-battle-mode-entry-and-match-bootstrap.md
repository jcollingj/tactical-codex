---
title: "001 - Battle Mode Entry and Match Bootstrap"
status: "done"
priority: 1
owner: "agent"
user_test: "user-test/001-battle-mode-entry-and-match-bootstrap.md"
user_test_status: "passed"
labels:
  - battle-ui
  - routing
  - api
---

# 001 - Battle Mode Entry and Match Bootstrap

## Goal
Enable users to launch a battle from an existing set piece with one click and land on a dedicated battle route with a created match.

## User Stories
- As a player, I can click `Play` from set piece list/editor and immediately enter battle mode.
- As a tester, I can create a battle without manual API calls or JSON payload crafting.

## Scope
- Add `Play` actions on set-piece surfaces.
- Call `POST /api/battle-matches` using selected `setPieceId`.
- Navigate to `/battle/:matchId` on success.
- Handle loading and create-failure states.

## Out of Scope
- Turn command UX (move/action/wait) beyond initial route bootstrap.

## Technical Approach
- Frontend routes:
  - Update `/Users/jacobcolling/tactical-codex/src/App.tsx` with battle route.
- Entry UI:
  - Update `/Users/jacobcolling/tactical-codex/src/pages/SetPiecesPage.tsx`.
  - Update `/Users/jacobcolling/tactical-codex/src/pages/SetPieceEditorPage.tsx`.
- API client:
  - Extend `/Users/jacobcolling/tactical-codex/src/lib/game-api.ts` with `createBattleMatch`.
- New page shell:
  - Add `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx` (initial loading + error + state fetch trigger).

## Deliverables
- Battle route exists and is navigable.
- Set-piece screens expose `Play` action.
- Match creation and redirect flow works end-to-end.

## Acceptance Criteria
- [x] `Play` is visible for saved set pieces with valid map/unit configuration.
- [x] Clicking `Play` creates a match and redirects to `/battle/:matchId`.
- [x] Create failure displays actionable error and does not navigate.
- [x] Direct visit to an invalid `/battle/:matchId` shows not-found style state.

## Validation Plan
- Playwright flow from set-piece list to battle screen.
- API contract check for create endpoint response shape usage.

## Dependencies
- Existing server endpoint `POST /api/battle-matches` from completed backend work.

## Risks and Split Points
- Risk: Duplicated create requests from double-click.
- Split option: add a small idempotent launch guard ticket if debounce/disable pattern is insufficient.

## Documentation Impact
- tight-update

## Execution Notes
- Implemented battle entry route and page:
  - `/Users/jacobcolling/tactical-codex/src/App.tsx`
  - `/Users/jacobcolling/tactical-codex/src/pages/BattlePage.tsx`
- Added battle match bootstrap API client methods:
  - `/Users/jacobcolling/tactical-codex/src/lib/game-api.ts`
- Added `Play` actions:
  - `/Users/jacobcolling/tactical-codex/src/pages/SetPiecesPage.tsx`
  - `/Users/jacobcolling/tactical-codex/src/pages/SetPieceEditorPage.tsx`

## Completion Notes
- Playwright evidence captured in:
  - `/Users/jacobcolling/tactical-codex/user-test/001-battle-mode-entry-and-match-bootstrap.md`
- Ticket closed after feature implementation + user-test pass evidence.
