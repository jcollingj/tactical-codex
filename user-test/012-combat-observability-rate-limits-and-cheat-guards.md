# Combat Observability, Rate Limits, and Cheat Guards

## Objective
Validate abuse-path protections, throttling behavior, and diagnostics for command/realtime layers.

## Preconditions
- App and API running locally
- Ability to generate repeated command attempts from browser automation

## Steps
1. Submit malformed command payload shape and observe response.
2. Submit oversized payload and observe response.
3. Rapidly submit valid commands to trigger rate limiting.
4. Confirm service remains responsive for normal interactions.
5. Inspect logs/metrics output for rejection reasons and request timing.

## Expected Results
- Malformed/oversized payloads are rejected with safe errors.
- Rate limits engage without crashing or deadlocking gameplay.
- Diagnostic outputs include actionable rejection/latency details.

## Last Run
- Date: 2026-02-21
- Runner: Codex (Playwright MCP)
- Status: Passed
- Notes:
  - Malformed payload test:
    - Invalid command discriminator returned `400` with structured validation error body.
  - Oversized payload test:
    - Oversized request body (`120k`) returned `400` safely.
  - Rate-limit burst test (`30` rapid command posts):
    - `accepted=1`, `rateLimited=5` (429/reason-based throttling observed), remaining requests safely rejected by normal command guards.
  - Service resilience check:
    - `GET /api/health` remained `{\"status\":\"ok\"}` after abuse-path burst.
