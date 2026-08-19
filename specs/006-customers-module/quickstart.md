# Quickstart: Validating the Customer Management Module

No automated test suite exists in this repository. This is the manual validation procedure to run
against the real ShipmentTracker backend before considering this feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL in `.env`
  (`VITE_API_BASE_URL`).
- At least one seeded `BranchManager` (or `SuperAdmin`) user for write scenarios, and an
  `Operator` user to confirm they have read-only access (unlike Employees/Vehicles, `Operator`
  DOES see this module).
- A handful of existing customers of both types is helpful but not required — Scenario 3 creates
  both if needed.

## Setup

```bash
npm install
npm run dev
```

Log in as `BranchManager` and navigate to the Customers module from the sidebar, under the
"Comercial" domain group (now an active link, not "Próximamente").

## Scenario 1 — Browse the directory with type and active/inactive filtering (US1 / FR-001–FR-003 / SC-001)

1. As `BranchManager`, open Customers. Confirm a list of active customers appears by default, each
   row showing the right display name for its type (full name for Individual, business name for
   Business).
2. Apply a type filter (Individual, then Business). Confirm only matching customers remain.
3. Switch the status filter to "inactive". Confirm only deactivated customers appear (may be empty
   until Scenario 5).
4. If more customers exist than one page, page through and confirm no duplicates/gaps.

## Scenario 2 — View customer details, both types (US2 / FR-004)

1. Open an Individual customer's details. Confirm the shared fields plus first name, last name,
   birth date (if set), and government id are shown.
2. Open a Business customer's details. Confirm the shared fields plus business name, tax id,
   legal representative, industry (if set), and credit limit (if set) are shown instead.

## Scenario 3 — Register both customer types (US3 / FR-005–FR-009)

1. As `BranchManager`, start registering a new customer, choose "Individual". Leave a required
   field empty and attempt to submit — confirm it's blocked.
2. Enter a malformed government id (not 18 characters in the CURP shape). Confirm submission is
   blocked with a clear message before it reaches the server.
3. Fill in all required Individual fields correctly and submit. Confirm the new customer appears
   in the directory (Scenario 1) as Individual with exactly the data entered.
4. Repeat steps 1–3 choosing "Business" instead, using a malformed tax id (not 12 characters in the
   RFC persona moral shape) for the format-validation case.
5. Attempt to register a customer reusing the email of one just created. Confirm the backend's
   conflict error is shown clearly (FR-008).
6. Attempt to register a second Individual customer reusing the same government id as the first —
   confirm it's blocked (FR-009) — then confirm a Business customer CAN reuse that same string as
   its tax id without conflict (the two uniqueness scopes are independent, per spec Assumptions).
7. As `Operator`, confirm the Customers module is visible and browsable, but the create action is
   not reachable/usable (FR-014).
8. As a role with no access at all (if one exists in your seed data), confirm the Customers entry
   point doesn't appear in the sidebar and the module isn't reachable directly (FR-015).

## Scenario 4 — Edit a customer, type is fixed (US4 / FR-010)

1. As `BranchManager`, open an existing customer for editing. Confirm the form is pre-filled with
   their current data, and their type (Individual/Business) is shown but not editable.
2. Change a shared field and a type-specific field, then save. Reopen their details (Scenario 2)
   and confirm both changes are reflected exactly, with the type unchanged.
3. Attempt to save with an email, government id, or tax id already used by a *different* customer
   of the applicable type. Confirm the conflict is blocked with a clear message.

## Scenario 5 — Deactivate and reactivate a customer (US5 / FR-011–FR-013 / SC-003)

1. As `BranchManager`, deactivate an active customer. Confirm it disappears from the default
   (active) list but appears under the "inactive" filter (Scenario 1).
2. Deactivate the same customer again. Confirm no error occurs and it remains inactive
   (idempotency).
3. Reactivate it (one-click action per research.md Decision 7 — should not require re-entering any
   data). Confirm it reappears in the active list with all original data and type-specific details
   intact.

## Scenario 6 — Read-only enforcement for `Operator` (Edge Case / FR-014 / SC-004)

As `Operator`, confirm across the whole module: the list and detail view work normally (unlike
Employees/Vehicles, where Operator has zero access), but no create/edit/deactivate/reactivate
control is reachable or functional — matching Branches' enforcement pattern exactly.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
npx tsc -b
npx eslint src/features/customers src/services/customerService.ts src/types/customer.ts src/types/auth.ts src/app/AppRouter.tsx
npx vite build
```

All three must complete without new errors (pre-existing, unrelated errors from prior features may
remain, per constitution Principle III).
