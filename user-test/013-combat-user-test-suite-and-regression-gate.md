# Combat User-Test Suite and Regression Gate

## Objective
Provide a single ordered runbook for smoke and full combat regression checks.

## Execution Template
Use this template for each scenario execution:

```md
## Last Run
- Date: YYYY-MM-DD
- Runner: <name>
- Status: Passed | Failed
- Evidence:
  - URL(s) tested
  - Key observed HUD states
  - Key command outcomes
- Notes:
  - Failure details (if any)
  - Owning ticket for follow-up
```

## Smoke Subset (Fast)
1. `user-test/001-battle-mode-entry-and-match-bootstrap.md`
2. `user-test/002-player-side-url-identity-and-turn-gating.md`
3. `user-test/004-movement-command-ui-and-path-validation.md`
4. `user-test/005-wait-command-turn-advance-and-budget-display.md`
5. `user-test/006-weapon-attack-command-flow.md`
6. `user-test/011-win-conditions-and-match-terminal-state.md`

## Full Regression Subset
1. `user-test/000-full-combat-enablement-scenario-matrix.md`
2. `user-test/001-battle-mode-entry-and-match-bootstrap.md`
3. `user-test/002-player-side-url-identity-and-turn-gating.md`
4. `user-test/003-battlefield-rendering-and-read-model.md`
5. `user-test/004-movement-command-ui-and-path-validation.md`
6. `user-test/005-wait-command-turn-advance-and-budget-display.md`
7. `user-test/006-weapon-attack-command-flow.md`
8. `user-test/007-ability-command-flow.md`
9. `user-test/008-hp-damage-defeat-and-unit-state-visuals.md`
10. `user-test/009-reconciliation-conflict-recovery-and-event-catchup.md`
11. `user-test/010-room-scoped-realtime-auth-and-reconnect.md`
12. `user-test/011-win-conditions-and-match-terminal-state.md`
13. `user-test/012-combat-observability-rate-limits-and-cheat-guards.md`
14. `user-test/014-combat-edge-case-and-adversarial-scenarios.md`

## Rerun Matrix (Required)
- If battle command schema changes:
  - Rerun `004`, `005`, `006`, `007`, `009`, `012`, `014`
- If turn ownership or player identity changes:
  - Rerun `002`, `005`, `009`, `010`, `014`
- If websocket/reconnect flow changes:
  - Rerun `009`, `010`, `014`
- If match completion rules change:
  - Rerun `008`, `011`, `014`
- If map/board rendering in battle changes:
  - Rerun `003`, `004`, `006`, `007`

## Dry-Run Checklist
- [ ] Every scenario file in full regression subset exists on disk.
- [ ] `user-test/index.md` links all combat scenarios (`000-014`).
- [ ] Smoke subset is still a strict subset of full regression list.
- [ ] Any failed scenario is linked to an owning ticket before merge.

## Exit Criteria
- Every scenario marked `Passed` with date and runner.
- Any failure linked back to owning ticket before release.
- No unresolved blockers in turn-loop, HP mutation, or terminal-state lockout.

## Last Run
- Date: Not run yet
- Runner: Pending
- Status: Pending
