---
title: "000 - Full Combat Enablement Epic"
status: "done"
priority: 0
owner: "agent"
user_test: "user-test/000-full-combat-enablement-scenario-matrix.md"
user_test_status: "passed"
labels:
  - battle-engine
  - planning
  - epic
---

# 000 - Full Combat Enablement Epic

## Goal
Deliver a fully playable battle loop from set-piece selection to match completion with authoritative multiplayer-safe rules and test-gated regressions.

## Combat Definition (User-Aligned)
Combat is considered fully enabled when all of the following are true:
- Player can enter battle mode directly from a set piece.
- Turn loop supports `move -> wait`, `move -> action -> wait`, and `action -> wait`.
- `action` supports weapon attack and class ability.
- Units have HP, lose HP on valid hits, and can be defeated.
- Turns rotate deterministically across sides.
- Player identity can be set from URL query param (for example `?player=1`).
- UI blocks out-of-turn and invalid commands.
- Realtime sync/reconcile handles conflicts and reconnect.
- Match end state stops further command mutation.

## Scope
- Full backlog decomposition for core loop, UX, multiplayer reliability, lifecycle completion, and hardening.
- User-test matrix covering happy paths, edge cases, and abuse paths.

## Out of Scope
- New class/content expansion beyond existing Archer/Knight/Mage combat requirements.
- Cosmetic polish not required for gameplay correctness.

## Deliverables
- Atomic tickets `001` through `013` with acceptance criteria, dependencies, and validation strategy.
- Matching `user-test/*.md` specs linked in `user-test/index.md`.

## Acceptance Criteria
- [x] Backlog tickets exist for every required combat capability and major risk area.
- [x] Each ticket includes explicit user stories and binary acceptance checks.
- [x] User-test coverage is mapped one-to-one with ticket intent.
- [x] Dependency chain supports incremental shipping without blocking refactors.

## Validation Plan
- Review ticket graph for missing behavior coverage.
- Confirm all required user constraints are represented (`?player=1`, turn rotation, HP, damage, action variants).
- Execute cross-ticket test suite in `013` before declaring combat release-ready.

## Dependencies
- Depends on existing completed backend foundation in `tasks/done/002-006`.

## Risks and Split Points
- Risk: Scope creep into non-essential UX polish.
- Split trigger: If a ticket touches backend + frontend + realtime infra simultaneously, split into backend contract ticket and UI integration ticket.

## Documentation Impact
- tight-update

## Execution Notes
- Completed and validated ticket stream `001` through `014` with Playwright user-test documentation.
- Closed final open tickets (`008`, `009`, `010`, `011`, `012`) in this run and aligned ticket metadata to `done/passed`.

## Completion Notes
- Master coverage and scenario references are consolidated in:
  - `/Users/jacobcolling/tactical-codex/user-test/000-full-combat-enablement-scenario-matrix.md`
