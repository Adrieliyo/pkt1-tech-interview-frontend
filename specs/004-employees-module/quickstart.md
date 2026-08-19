# Quickstart: Validating the Employee Management Module

No automated test suite exists in this repository. This is the manual validation procedure to run
against the real ShipmentTracker backend before considering this feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL in `.env`
  (`VITE_API_BASE_URL`).
- At least one seeded `BranchManager` (or `SuperAdmin`) user for write scenarios, and an
  `Operator` user to confirm the module is fully unreachable to them.
- At least one active branch already in the backend, to assign employees to (reuse Branches
  feature data — create one via the Branches module if none exists).
- A handful of existing employees, mixed across branches/roles, is helpful but not required —
  Scenario 3 creates one if needed.

## Setup

```bash
npm install
npm run dev
```

Log in as `BranchManager` and navigate to the Employees module from the sidebar (now an active
link, not "Próximamente").

## Scenario 1 — Browse the active directory (US1 / FR-001–FR-003 / SC-001)

1. As `BranchManager`, open Employees. Confirm a list of active employees appears. Confirm there
   is **no** active/inactive toggle anywhere on this screen (research.md Decision 3 — this is
   correct, not a missing feature).
2. Apply a branch filter. Confirm only employees assigned to that branch remain.
3. Apply a role filter (with or without the branch filter also active). Confirm only matching
   employees remain.
4. If more employees exist than one page, page through and confirm no duplicates/gaps.

## Scenario 2 — View employee details (US2 / FR-004)

1. Open any employee's details (read-only view).
2. Confirm full name, email, phone (or its absence shown plainly, not as a placeholder), role,
   employee number, assigned branch, hire date, and creation date are all shown.

## Scenario 3 — Create an employee (US3 / FR-005–FR-008)

1. As `BranchManager`, start creating a new employee. Leave a required field empty (e.g. employee
   number) and attempt to submit. Confirm submission is blocked with a clear message.
2. Fill in all required fields, including selecting an active branch and a role, and submit.
   Confirm the new employee appears in the directory (Scenario 1) with exactly the data entered.
3. Attempt to create a second employee reusing the same email or employee number as the one just
   created. Confirm the backend's conflict error is shown clearly (FR-008) and no duplicate is
   created.
4. As `Operator`, confirm the Employees entry point is not even visible in the sidebar, and that
   navigating to it directly does not work (FR-013, SC-003).

## Scenario 4 — Edit an employee, including branch/role reassignment (US4 / FR-009)

1. As `BranchManager`, open an existing employee for editing. Confirm the form is pre-filled with
   their current data.
2. Change their assigned branch and their role, then save. Reopen their details (Scenario 2) and
   confirm both changes are reflected exactly.
3. Attempt to save with an email or employee number already used by a *different* employee.
   Confirm the conflict is blocked with a clear message (FR-008 applies identically on edit).

## Scenario 5 — Deactivate an employee (US5 / FR-010–FR-012)

1. As `BranchManager`, deactivate an active employee from the list. Confirm a clear confirmation
   of what happened is shown (research.md Decision 3), and that the employee no longer appears in
   the directory on the next load.
2. Immediately (same session, employee still referenced in local state per research.md Decision
   6), use the one-click "Reactivar" action if still reachable, or otherwise confirm there is no
   other way in this feature to browse back to that now-inactive employee — this is expected
   (FR-012), not a bug to fix.
3. If reactivation was performed in step 2, confirm the employee reappears in the directory with
   all its data intact.

## Scenario 6 — Full module read-only enforcement for `Operator` (Edge Case / FR-013 / SC-003)

As `Operator`, confirm across the whole module: no sidebar entry, no reachable list/detail/create/
edit/deactivate — unlike Branches, `Operator` has *zero* access here, not read-only access.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
npx tsc -b
npx eslint src/features/employees src/services/employeeService.ts src/types/employee.ts src/types/auth.ts
npx vite build
```

All three must complete without new errors (pre-existing, unrelated errors from prior features may
remain, per constitution Principle III).
