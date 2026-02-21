# Movement Rules, Pathfinding, and Terrain Costs

## Objective
Implement deterministic movement validation and path cost rules so movement commands are fair, predictable, and tied to map terrain/elevation.

## Plan
- Red: add failing tests for legal/illegal movement paths, blocked tiles, and movement-point spending.
- Define movement-cost rules per tile type and elevation delta.
- Add path validation (contiguous steps, map bounds, occupancy checks, no teleport gaps).
- Implement deterministic pathfinding helper for server-side range previews and validation parity.
- Persist movement-related telemetry in combat log events.
- Green + refactor: optimize hot path queries and add regression tests for edge path cases.

## Acceptance Criteria
- [x] Movement command rejects out-of-bounds, non-contiguous, and blocked paths.
- [x] Movement points are spent according to terrain + elevation costs.
- [x] Unit stops at the last legal tile if partial movement behavior is enabled, otherwise command is fully rejected by rule.
- [x] Server and client share one movement-cost contract via shared schemas/types.
- [x] Tests cover flat, elevated, and mixed-terrain movement cases.

## Execution Notes
- Added deterministic server-side path validation and terrain-cost resolution (`grass`, `road`, `forest`, `mountain`, `water`) in `src/server/db.ts`.
- Added elevation-aware movement cost and blocked-tile rejection (`water` currently impassable).
- Added occupancy/contiguity checks to prevent teleport jumps and stepping onto occupied units.

## Completion Notes
- Completed.
- Remaining work: add optional partial-move behavior if design requires it and move-preview path generation in the frontend.
