# Battle Session and Turn Loop

## Objective
Introduce a server-authoritative battle session engine with deterministic turn progression and per-turn command budgeting that supports:
- move + attack + wait
- move + wait
- attack-only + wait

## Plan
- Red: Add failing integration tests for session creation, turn ownership, and the move/useAction/wait flow.
- Add runtime data model for `battle_sessions`, `battle_players`, `battle_units`, and `battle_turn_state`.
- Define shared Zod schemas for battle state and command envelopes, including `expectedRevision` and `clientActionId`.
- Add battle APIs for:
  - creating sessions from set pieces
  - fetching battle state
  - submitting turn commands
- Implement turn reducer rules server-side:
  - `move` spends movement budget
  - `useAction` spends one action slot
  - `wait` ends turn immediately
  - turn can auto-end when budgets are exhausted
- Enforce deterministic initiative advancement and server-only turn transitions.
- Emit match-scoped turn events for UI rendering and reconciliation.
- Green + refactor: make tests pass and add regression tests for out-of-turn and duplicate-command cases.

## Acceptance Criteria
- [x] Session can be created from a set piece with units assigned to player sides.
- [x] Active unit can execute `move` then `useAction` then `wait` in one turn.
- [x] Active unit can execute `move` then `wait` without consuming an action.
- [x] Active unit can execute `useAction` without moving first.
- [x] `useAction` supports `weapon`, `ability`, and `item` action kinds at the schema layer.
- [x] Out-of-turn or unauthorized commands are rejected with clear errors.
- [x] Duplicate `clientActionId` submissions are idempotent.
- [x] `expectedRevision` mismatch returns conflict and does not mutate state.
- [x] Turn-advance events are broadcast from server state transitions only.

## Execution Notes
- Implemented server authoritative `TacticalBattle` state, command reducer, and turn progression in `src/server/db.ts`.
- Added command envelope validation and typed command schemas in `src/server/api.ts`.
- Added event emission (`battle.turn.ended`, `battle.turn.started`) and revision increments on accepted actions.
- Added idempotent replays in command submission using `clientActionId`.

## Completion Notes
- Completed.
- Remaining work: integrate UI client side turn loop wiring (`008-battle-ui-command-flow-and-reconciliation`) and websocket room-scoping auth.
