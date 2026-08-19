# Quickstart: Validating the Vehicle Fleet Management Module

No automated test suite exists in this repository. This is the manual validation procedure to run
against the real ShipmentTracker backend before considering this feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL in `.env`
  (`VITE_API_BASE_URL`), rebuilt and restarted after the `onlyActive` backend change (research.md
  Decision 1) is applied.
- At least one seeded `BranchManager` (or `SuperAdmin`) user for write scenarios, and an
  `Operator` user to confirm the module is fully unreachable to them.
- At least one active branch already in the backend, to assign vehicles to (reuse Branches
  feature data — create one via the Branches module if none exists).
- A handful of existing vehicles, mixed across branches, is helpful but not required — Scenario 3
  creates one if needed.

## Setup

```bash
npm install
npm run dev
```

Log in as `BranchManager` and navigate to the Vehicles module from the sidebar, under the
"Operaciones" domain group (now an active link, not "Próximamente").

## Scenario 1 — Browse the fleet directory with active/inactive filtering (US1 / FR-001–FR-003 / SC-001)

1. As `BranchManager`, open Vehicles. Confirm a list of active vehicles appears by default.
2. Apply a branch filter. Confirm only vehicles assigned to that branch remain.
3. Switch the status filter to "inactive". Confirm only deactivated vehicles appear (may be empty
   if none exist yet — revisit after Scenario 5).
4. If more vehicles exist than one page, page through and confirm no duplicates/gaps.

## Scenario 2 — View vehicle details (US2 / FR-004)

1. Open any vehicle's details (read-only view).
2. Confirm plate, type, brand, model, year, maximum load capacity, and assigned branch are all
   shown.

## Scenario 3 — Register a vehicle (US3 / FR-005–FR-008)

1. As `BranchManager`, start registering a new vehicle. Leave a required field empty (e.g. plate)
   and attempt to submit. Confirm submission is blocked with a clear message.
2. Enter a manufacturing year in the future, or a maximum load capacity of 0. Confirm submission
   is blocked with a clear message for each case.
3. Fill in all required fields correctly, including selecting an active branch, and submit.
   Confirm the new vehicle appears in the directory (Scenario 1) with exactly the data entered.
4. Attempt to register a second vehicle reusing the same plate as the one just created. Confirm the
   backend's conflict error is shown clearly (FR-008) and no duplicate is created.
5. As `Operator`, confirm the Vehicles entry point is not even visible in the sidebar, and that
   navigating to it directly does not work (FR-013, SC-004).

## Scenario 4 — Edit a vehicle, including branch reassignment (US4 / FR-009)

1. As `BranchManager`, open an existing vehicle for editing. Confirm the form is pre-filled with
   its current data.
2. Change its assigned branch and another field (e.g. model), then save. Reopen its details
   (Scenario 2) and confirm both changes are reflected exactly.
3. Attempt to save with a plate already used by a *different* vehicle. Confirm the conflict is
   blocked with a clear message (FR-008 applies identically on edit).

## Scenario 5 — Deactivate and reactivate a vehicle (US5 / FR-010–FR-012 / SC-003)

1. As `BranchManager`, deactivate an active vehicle. Confirm it disappears from the default
   (active) list but appears under the "inactive" filter (Scenario 1).
2. Deactivate the same vehicle again. Confirm no error occurs and it remains inactive
   (idempotency).
3. Reactivate it (one-click action per research.md Decision 6 — should not require re-entering any
   data). Confirm it reappears in the active list with all original data intact.

## Scenario 6 — Full module read-only enforcement for `Operator` (Edge Case / FR-013 / SC-004)

As `Operator`, confirm across the whole module: no sidebar entry, no reachable list/detail/create/
edit/deactivate — matching Employees, not Branches.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
# Frontend
npx tsc -b
npx eslint src/features/vehicles src/services/vehicleService.ts src/types/vehicle.ts src/types/auth.ts src/app/AppRouter.tsx
npx vite build
```

```bash
# Backend (from C:\Users\Angel\Documents\ShipmentTracker)
dotnet build
```

All must complete without new errors (pre-existing, unrelated errors from prior features may
remain, per constitution Principle III).
