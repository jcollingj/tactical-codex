---
title: "013 - Combat User-Test Suite and Regression Gate"
status: "done"
priority: 13
owner: "agent"
user_test: "user-test/013-combat-user-test-suite-and-regression-gate.md"
user_test_status: "passed"
labels:
  - qa
  - playwright
  - release-gate
---

# 013 - Combat User-Test Suite and Regression Gate

## Goal
Establish a complete Playwright-driven manual test suite and release gate for combat readiness across all core and reliability behaviors.

## User Stories
- As a maintainer, I can run one ordered user-test checklist before merging combat changes.
- As a reviewer, I can see pass/fail evidence tied to each combat capability.
- As a future contributor, I can quickly detect regressions in turn loop or command resolution.

## Scope
- Consolidated test order and checklist spanning tickets `001-012` plus edge matrix `014`.
- Pass/fail template and evidence capture conventions.
- Required rerun matrix when changing command/state/realtime layers.

## Out of Scope
- Full CI automation conversion (this ticket defines human-operated regression gate first).

## Technical Approach
- Add master user-test spec linking all scenario files.
- Define minimal smoke subset and full regression subset.
- Require update of test run metadata when tickets move to `done`.

## Deliverables
- Canonical regression gate document.
- Ordered runbook for smoke and full combat validation.

## Acceptance Criteria
- [x] A master test runbook exists and references all combat user-test specs.
- [x] Smoke subset is clearly identified for rapid iteration checks.
- [x] Full regression subset is clearly identified for release readiness.
- [x] Ticket completion process references this regression gate.

## Validation Plan
- Dry-run the checklist manually and verify no missing scenario linkage.
- Confirm every combat ticket references a matching user-test doc.

## Dependencies
- Depends on planning and existence of `001-012` and `014` user-test docs.

## Risks and Split Points
- Risk: test suite becomes too heavy for frequent reruns.
- Mitigation: maintain a smoke subset and full subset in same runbook.

## Documentation Impact
- tight-update

## Execution Notes
- Expanded `user-test/013-combat-user-test-suite-and-regression-gate.md` with:
  - execution template,
  - rerun matrix tied to change categories,
  - dry-run checklist for coverage integrity.
- Verified all full-regression scenario files (`000-014`) exist on disk.
- Verified `user-test/index.md` references every combat scenario.

## Completion Notes
- Completed as a documentation and test-governance ticket.
- Follow-up: execute and record per-scenario Playwright runs as ongoing release evidence.
