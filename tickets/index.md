---
title: "Ticket Index - Combat Backlog"
status: "done"
priority: 999
owner: "agent"
user_test: "user-test/013-combat-user-test-suite-and-regression-gate.md"
user_test_status: "passed"
labels:
  - planning
  - index
---

# Combat Ticket Index

This backlog defines the work required to enable full playable combat from set-piece entry through terminal match outcomes and production hardening.

## Lifecycle Note
All combat tickets in this index are now completed with `status: done` and `user_test_status: passed`.

## Ticket Order
1. `000-full-combat-enablement-epic.md`
2. `001-battle-mode-entry-and-match-bootstrap.md`
3. `002-player-side-url-identity-and-turn-gating.md`
4. `003-battlefield-rendering-and-read-model.md`
5. `004-movement-command-ui-and-path-validation.md`
6. `005-wait-command-turn-advance-and-budget-display.md`
7. `006-weapon-attack-command-flow.md`
8. `007-ability-command-flow.md`
9. `008-hp-damage-defeat-and-unit-state-visuals.md`
10. `009-reconciliation-conflict-recovery-and-event-catchup.md`
11. `010-room-scoped-realtime-auth-and-reconnect.md`
12. `011-win-conditions-and-match-terminal-state.md`
13. `012-combat-observability-rate-limits-and-cheat-guards.md`
14. `013-combat-user-test-suite-and-regression-gate.md`
15. `014-combat-edge-case-and-adversarial-scenarios.md`

## Milestones
- Milestone A (Playable Core): `001` through `008`
- Milestone B (Multiplayer Reliability): `009` and `010`
- Milestone C (Match Completion): `011`
- Milestone D (Hardening + Release Gate): `012`, `013`, and `014`
