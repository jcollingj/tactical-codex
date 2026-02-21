# User Test Index

## Existing
- `set-piece-hotkeys-team-toggle.md`: Verify set-piece keyboard controls for inserting a unit and toggling team with hotkeys.

## Combat Program
- `000-full-combat-enablement-scenario-matrix.md`: Master scenario coverage map for full combat readiness.
- `001-battle-mode-entry-and-match-bootstrap.md`: Validate entering battle mode from set pieces and route bootstrap behavior.
- `002-player-side-url-identity-and-turn-gating.md`: Validate `?player=1`/`?player=2` identity and out-of-turn command blocking.
- `003-battlefield-rendering-and-read-model.md`: Validate authoritative board/unit/HUD render and refresh stability.
- `004-movement-command-ui-and-path-validation.md`: Validate legal movement and invalid path rejection behavior.
- `005-wait-command-turn-advance-and-budget-display.md`: Validate wait command, budget display, and turn rotation updates.
- `006-weapon-attack-command-flow.md`: Validate weapon attack command execution and HP mutation.
- `007-ability-command-flow.md`: Validate ability command execution across target modes and AP checks.
- `008-hp-damage-defeat-and-unit-state-visuals.md`: Validate HP/defeat lifecycle and defeated-state gating.
- `009-reconciliation-conflict-recovery-and-event-catchup.md`: Validate stale revision conflict recovery and event catch-up.
- `010-room-scoped-realtime-auth-and-reconnect.md`: Validate room isolation, auth checks, and reconnect replay.
- `011-win-conditions-and-match-terminal-state.md`: Validate match completion metadata and post-terminal command lockout.
- `012-combat-observability-rate-limits-and-cheat-guards.md`: Validate abuse guards and diagnostics behavior.
- `013-combat-user-test-suite-and-regression-gate.md`: Ordered smoke/full regression runbook for combat release readiness.
- `014-combat-edge-case-and-adversarial-scenarios.md`: Exhaustive negative-path and race-condition validation matrix.
