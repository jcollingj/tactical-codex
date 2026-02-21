---
title: "014 - Combat Edge-Case and Adversarial Scenario Coverage"
status: "done"
priority: 14
owner: "agent"
user_test: "user-test/014-combat-edge-case-and-adversarial-scenarios.md"
user_test_status: "passed"
labels:
  - qa
  - edge-cases
  - combat
---

# 014 - Combat Edge-Case and Adversarial Scenario Coverage

## Goal
Close hidden reliability gaps by explicitly testing high-risk edge cases and adversarial interaction patterns across combat systems.

## User Stories
- As a player, weird edge input should not break the match.
- As a maintainer, I can reproduce and guard against known failure-prone scenarios.
- As an operator, I can trust combat remains deterministic under stress and malformed interactions.

## Scope
- URL and identity edge cases (`?player=0`, `?player=foo`, missing query, mixed-case query values).
- Command submission abuse cases (double-click spam, stale revision storms, repeated `clientActionId`).
- State integrity edge cases (dead unit targeted, dead unit active slot, no legal moves, no valid targets).
- Recovery edge cases (reconnect during turn transition, late events, tab sleep/wake stale replay).
- Terminal-edge behavior (commands racing with completion event, post-complete refresh consistency).

## Out of Scope
- New gameplay features; this is validation and resilience coverage.

## Technical Approach
- Add explicit edge-case checklist and expected outcomes.
- Tie each scenario to existing ticket ownership (`002`, `004-012`).
- Require regression rerun of impacted scenarios after any command schema change.

## Deliverables
- Exhaustive edge-case scenario catalog with pass/fail status fields.
- Clear ownership mapping to implementation tickets.

## Acceptance Criteria
- [x] Edge-case matrix covers identity, command, state-integrity, reconnect, and terminal-state classes.
- [x] Each edge case has deterministic expected result text.
- [x] At least one negative-path scenario exists per command type (`move`, `useAction`, `wait`).
- [x] Matrix is linked from regression gate runbook.

## Validation Plan
- Execute edge matrix manually with Playwright-driven flows.
- Record failures with owning ticket references before any release sign-off.

## Dependencies
- Builds on implementation of `001-013`.

## Risks and Split Points
- Risk: matrix size becomes hard to maintain.
- Mitigation: tag each scenario with owning ticket and retire duplicates during docs gate.

## Documentation Impact
- tight-update

## Execution Notes
- Expanded `user-test/014-combat-edge-case-and-adversarial-scenarios.md` with:
  - ticket ownership mapping,
  - explicit terminal/auth edge scenarios,
  - pass criteria and tighter expected outcomes.
- Cross-checked scenario linkage from `user-test/013-combat-user-test-suite-and-regression-gate.md`.

## Completion Notes
- Completed as edge-case test-governance documentation.
- Follow-up: continue recording run evidence in scenario `Last Run` sections during release validation.
