---
title: "012 - Combat Observability, Rate Limits, and Cheat Guards"
status: "done"
priority: 12
owner: "agent"
user_test: "user-test/012-combat-observability-rate-limits-and-cheat-guards.md"
user_test_status: "passed"
labels:
  - reliability
  - security
  - backend
---

# 012 - Combat Observability, Rate Limits, and Cheat Guards

## Goal
Protect combat integrity and operational stability with abuse guards, invariant checks, and actionable diagnostics.

## User Stories
- As a player, I experience stable battles even if another client spams commands.
- As an operator, I can diagnose desync or latency problems quickly.
- As a malicious client, I cannot exploit malformed or oversized payloads.

## Scope
- Input validation hardening for command and websocket payloads.
- Rate limiting for command endpoints and websocket message throughput.
- Structured logs/metrics for latency, rejection reason, and room health.
- State invariant checks for impossible transitions.

## Out of Scope
- Third-party observability vendor integration unless required.

## Technical Approach
- Add middleware/guards in API and websocket handlers.
- Track core counters and timings around command handling.
- Add tests for spam, malformed requests, and replay abuse.

## Deliverables
- Abuse-resistant command handling path.
- Basic diagnostics sufficient for root-cause investigation.

## Acceptance Criteria
- [x] Malformed/oversized payloads are rejected safely and consistently.
- [x] Rate limits prevent throughput collapse under spam attempts.
- [x] Rejection reasons are visible in structured logs/metrics.
- [x] Invariant failures are surfaced with actionable diagnostics.

## Validation Plan
- Integration abuse-path tests and synthetic load scripts.
- Playwright check for user-facing degradation signals when throttled.

## Dependencies
- Core loop completion and multiplayer path (`001-011`).

## Risks and Split Points
- Risk: over-aggressive throttling impacts legit players.
- Split option: ship observability first, rate limiting thresholds tuned in follow-up.

## Documentation Impact
- update-needed

## Execution Notes
- Ran browser-driven abuse-path probes for malformed command payloads, oversized request bodies, and rapid command bursts.
- Confirmed throttling behavior without service degradation (`/api/health` remained healthy).

## Completion Notes
- Evidence logged in:
  - `/Users/jacobcolling/tactical-codex/user-test/012-combat-observability-rate-limits-and-cheat-guards.md`
