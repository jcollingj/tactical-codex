# Battle UI Command Flow and Reconciliation

## Objective
Deliver a playable battle mode that launches from a set piece, supports move/useAction/wait turn flow, and reconciles authoritative server state.

## Plan
- Red: add failing Playwright user-test doc and flow for "open set piece -> enter battle -> issue move/useAction/wait".
- Add API client methods for:
  - creating a battle match from `setPieceId`
  - fetching battle state
  - submitting commands
  - polling/catching up battle events
- Add battle pages/routes:
  - set-piece list/editor action to "Play"
  - battle page route bound to `matchId`
- Build battle HUD:
  - active unit and side turn indicator
  - move/action availability and revision display
  - target and command controls for move/useAction/wait
- Implement reconciliation:
  - include `expectedRevision` + `clientActionId` for all commands
  - on conflict/rejection, refetch state and replay event feed from `afterEventId`
  - disable controls when turn ownership does not match local side
- Render timeline/event feed from server events with clear command outcomes.
- Green + refactor: remove duplicate state transitions in client and centralize battle state reducer/hooks.

## Acceptance Criteria
- [ ] User can launch battle mode from an existing set piece without manual API calls.
- [ ] Active player can issue move, useAction, and wait from UI controls.
- [ ] UI blocks commands when it is not the local player's turn.
- [ ] Revision conflicts trigger reconcile flow and state refresh.
- [ ] Timeline/event feed clearly shows turn and action resolutions.
- [ ] Playwright user-test flow verifies end-to-end "enter battle and play one full turn" behavior.

## Execution Notes
- Planning outcome (Feb 21, 2026): this ticket is the first "playable battle mode" milestone and should start immediately after `007` room/auth/reconnect work.

## Completion Notes
