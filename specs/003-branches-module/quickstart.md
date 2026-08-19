# Quickstart: Validating the Branch Management Module

No automated test suite exists in this repository. This is the manual validation procedure to run
against the real ShipmentTracker backend before considering this feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL in `.env`
  (`VITE_API_BASE_URL`), with the CORS/`SameSite=None` fixes from feature 002 already applied and
  the backend restarted.
- At least one seeded user per role you want to test: `BranchManager` (or `SuperAdmin`) for
  write scenarios, `Operator` for read-only scenarios.
- At least a handful of existing branches in the backend (mixed types, at least one inactive) —
  or create them as part of Scenario 2 below.

## Setup

```bash
npm install
npm run dev
```

Log in and navigate to the Branches module from the sidebar (now an active link, not
"Próximamente").

## Scenario 1 — Browse the directory (US1 / FR-001–FR-003 / SC-001)

1. As `Operator` or `BranchManager`, open Branches. Confirm a list of **active** branches appears
   by default.
2. Apply a branch type filter. Confirm only matching branches remain.
3. Switch the status filter to "inactive". Confirm only deactivated branches appear (may be empty
   if none exist yet — revisit after Scenario 4).
4. If more branches exist than one page, page through and confirm no duplicates/gaps.

## Scenario 2 — View branch details (US2 / FR-004)

1. Open any branch's details (read-only view).
2. Confirm all base fields are shown, and all 7 days of its schedule are listed — each either
   marked closed or showing open/close times.

## Scenario 3 — Create a branch with a full weekly schedule (US3 / FR-005–FR-007)

1. As `BranchManager`, start creating a new branch. Fill in the required fields.
2. Leave one day of the schedule with no open/close time while marked "open". Attempt to submit.
   Confirm submission is blocked with a clear message identifying that day.
3. Fix the schedule (mark it closed, or set valid open < close times for every day) and submit.
4. Confirm the new branch appears in the directory (Scenario 1) with exactly the data and
   schedule entered.
5. As `Operator`, confirm the create action is not reachable/usable (FR-012, SC-004).

## Scenario 4 — Edit a branch, including its schedule (US4 / FR-008)

1. As `BranchManager`, open an existing branch for editing. Confirm the form is pre-filled with
   its current data and full schedule.
2. Change one field and one day's schedule (e.g., mark a previously-open day as closed). Save.
3. Reopen the branch's details (Scenario 2) and confirm both changes are reflected exactly.

## Scenario 5 — Deactivate and reactivate (US5 / FR-009–FR-011 / SC-003)

1. As `BranchManager`, deactivate an active branch. Confirm it disappears from the default
   (active) list but appears under the "inactive" filter.
2. Deactivate the same branch again. Confirm no error occurs and it remains inactive
   (idempotency).
3. Reactivate it (one-click action per research.md Decision 6 — should not require re-entering
   any data). Confirm it reappears in the active list with all original data and schedule intact.

## Scenario 6 — Read-only enforcement (Edge Case / FR-012 / SC-004)

As `Operator`, confirm across the whole module: the list and detail view work normally, but no
create/edit/deactivate/reactivate control is reachable or functional.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
npx tsc -b
npx eslint src/features/branches src/services/branchService.ts src/types/branch.ts
npx vite build
```

All three must complete without new errors (pre-existing, unrelated errors from prior features may
remain, per constitution Principle III).
