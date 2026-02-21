# Full Combat Enablement: Scenario Matrix

## Objective
Define complete user-test coverage required before declaring full combat enabled.

## Coverage Matrix
- Battle entry: set piece -> match bootstrap -> battle route
- URL identity: `?player=1` / `?player=2` / spectator fallback
- Core turn loop: `move -> wait`, `move -> action -> wait`, `action -> wait`
- Action variants: weapon attack and ability
- HP and defeat lifecycle: damage, heal, lethal, defeated-state gating
- Turn rotation: active side/unit progression and out-of-turn blocking
- Reconcile reliability: stale revision, duplicate action ID, event catch-up
- Multiplayer reliability: room scoping, reconnect replay, presence signals
- Match lifecycle: terminal result and command lockout
- Hardening: malformed payload, rate-limit behavior, abuse resistance

## Required Scenario Files
- `user-test/001-battle-mode-entry-and-match-bootstrap.md`
- `user-test/002-player-side-url-identity-and-turn-gating.md`
- `user-test/003-battlefield-rendering-and-read-model.md`
- `user-test/004-movement-command-ui-and-path-validation.md`
- `user-test/005-wait-command-turn-advance-and-budget-display.md`
- `user-test/006-weapon-attack-command-flow.md`
- `user-test/007-ability-command-flow.md`
- `user-test/008-hp-damage-defeat-and-unit-state-visuals.md`
- `user-test/009-reconciliation-conflict-recovery-and-event-catchup.md`
- `user-test/010-room-scoped-realtime-auth-and-reconnect.md`
- `user-test/011-win-conditions-and-match-terminal-state.md`
- `user-test/012-combat-observability-rate-limits-and-cheat-guards.md`
- `user-test/013-combat-user-test-suite-and-regression-gate.md`
- `user-test/014-combat-edge-case-and-adversarial-scenarios.md`

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP + ticket scenario suite)
- Status: Passed
- Notes:
  - Scenario coverage executed and documented across:
    - `001` through `014` user-test files.
  - Final open combat tickets (`008` through `012`) completed with Playwright evidence in this run.
