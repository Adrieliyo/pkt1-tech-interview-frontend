# Quickstart: Validating the Order Management Module

No automated test suite exists in this repository. This is the manual validation procedure to run
against the real ShipmentTracker backend before considering this feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL in `.env`
  (`VITE_API_BASE_URL`).
- At least one seeded `BranchManager` (or `SuperAdmin`) user for convert scenarios, and an
  `Operator` user to confirm they have full access to everything except convert.
- At least one active `Customer` and one active `Branch` (for the DropOff pickup type) already
  seeded — Scenario 3 needs both to exist.

## Setup

```bash
npm install
npm run dev
```

Log in as `BranchManager` and navigate to the Orders module from the sidebar, under the
"Comercial" domain group (now an active link, not "Próximamente").

## Scenario 1 — Browse the list with status filtering (US1 / FR-001–FR-002 / SC-001)

1. As `BranchManager`, open Orders. Confirm a list of orders appears (most recently created
   first), each row showing at least order number, customer, status, and service type.
2. Apply the status filter (Pending, then Confirmed, then Converted, then Cancelled). Confirm only
   matching orders remain for each.
3. If more orders exist than one page, page through and confirm no duplicates/gaps.

## Scenario 2 — View order details, by row and by order number (US2 / FR-003)

1. Open an order's details from the list. Confirm every field is shown, including the correct
   pickup-method section (pickup address + scheduled time for HomePickup, origin branch for
   DropOff).
2. Use the order-number search box to look up that same order by its `orderNumber`. Confirm the
   same details appear.
3. Search for an order number that doesn't exist. Confirm a clear "not found" message appears
   instead of a broken screen.

## Scenario 3 — Create both pickup types (US3 / FR-004–FR-006)

1. As `BranchManager` or `Operator`, start creating a new order, select a customer, choose
   "HomePickup", provide a pickup address and a scheduled time in the future, and fill in all
   other required fields. Submit and confirm the order appears in the list as `Pending` with an
   auto-assigned order number.
2. Repeat choosing "DropOff" and selecting an origin branch instead. Confirm it's created
   correctly with no pickup address/scheduled time.
3. Leave a required field empty and attempt to submit — confirm it's blocked.
4. Choose HomePickup but pick a scheduled time in the past, or choose DropOff without selecting a
   branch — confirm submission is blocked with a clear message before it reaches the server.
5. Enter a declared weight, width, height, or length of zero — confirm submission is blocked.

## Scenario 4 — Edit a pending order, customer is fixed (US4 / FR-007–FR-008)

1. Open a `Pending` order for editing. Confirm the form is pre-filled with its current data and
   its customer is shown but not editable.
2. Change a field and save. Reopen its details (Scenario 2) and confirm the change is reflected,
   with the customer unchanged.
3. Confirm the order (Scenario 5), then confirm no edit action is available for it anymore.

## Scenario 5 — Confirm a pending order (US5 / FR-009–FR-010)

1. Confirm a `Pending` order. Confirm its status becomes `Confirmed` and that no edit or confirm
   action remains available for it.
2. Confirm that a `Confirmed`, `Converted`, or `Cancelled` order never shows a confirm action.

## Scenario 6 — Cancel a pending order, terminal (US6 / FR-011–FR-013)

1. Cancel a different `Pending` order. Confirm its status becomes `Cancelled`, the record still
   appears in the list (filterable by the `Cancelled` status), and no further action is available
   on it.
2. Confirm a `Confirmed` or `Converted` order never shows a cancel action.
3. (Race check, optional) If reachable, attempt to cancel an order that's already `Cancelled` via
   a stale UI state — confirm the backend's 400 ("Only pending orders can be cancelled.") is shown
   clearly rather than silently succeeding (research.md Decision 7).

## Scenario 7 — Convert a confirmed order into a shipment (US7 / FR-014–FR-017 / SC-006)

1. As `BranchManager`, convert the `Confirmed` order from Scenario 5. Confirm its status becomes
   `Converted`, and a confirmation showing the new shipment's tracking number is displayed.
2. Confirm no further action is available on that order afterward.
3. Confirm a `Pending`, `Converted`, or `Cancelled` order never shows a convert action.
4. As `Operator`, open the same (or another) `Confirmed` order and confirm the convert action is
   not visible or reachable, even though every other action on the module works normally for them.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
npx tsc -b
npx eslint src/features/orders src/services/orderService.ts src/types/order.ts src/types/auth.ts src/app/AppRouter.tsx
npx vite build
```

All three must complete without new errors (pre-existing, unrelated errors from prior features may
remain, per constitution Principle III).
