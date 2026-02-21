# Observability, Load Tests, and Cheat Guards

## Objective
Harden the battle engine with production-grade diagnostics, performance checks, and anti-cheat validation around command handling.

## Plan
- Red: add failing tests for malformed command abuse and replay/spam scenarios.
- Add structured logs/metrics for command latency, rejection causes, and websocket delivery health.
- Implement rate limiting and payload-size guards for command endpoints and websocket messages.
- Add simulation/load test scripts for concurrent matches and reconnect churn.
- Add invariant checks to detect impossible state transitions.
- Green + refactor: document SLO baselines and alert thresholds.

## Acceptance Criteria
- [ ] Command validation rejects malformed or malicious payloads consistently.
- [ ] Rate limits and guardrails prevent command spam degradation.
- [ ] Load tests demonstrate stable turn processing under target concurrency.
- [ ] Metrics/logging make root-cause analysis feasible for battle desync incidents.
- [ ] Tests cover anti-cheat and abuse-path regressions.

## Execution Notes

## Completion Notes
