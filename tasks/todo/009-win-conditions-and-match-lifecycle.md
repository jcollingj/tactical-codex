# Win Conditions and Match Lifecycle

## Objective
Implement objective and elimination-based victory rules with deterministic match end transitions and persisted results.

## Plan
- Red: add failing tests for elimination wins, objective wins, and draw/timeout edge cases.
- Define win-condition schemas tied to set pieces or match templates.
- Implement end-of-turn and end-of-action win-condition evaluation.
- Add terminal match states with winner metadata and completion timestamps.
- Emit match-ended events and expose result API payloads.
- Green + refactor: ensure no further commands are accepted after terminal state.

## Acceptance Criteria
- [ ] Match ends deterministically when configured win conditions are met.
- [ ] Winner/draw outcomes persist and are queryable.
- [ ] No move/useAction/wait commands are accepted after match end.
- [ ] Match-ended events include reason and winning side metadata.
- [ ] Tests cover elimination and non-elimination objective rules.

## Execution Notes

## Completion Notes
