# Quickstart: Validating Shipment List Pagination

There is no automated test suite in this repository. This guide is the manual validation
procedure for this feature, to be run against the real ShipmentTracker backend before considering
the feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL configured in `.env`
  (`VITE_API_BASE_URL`).
- At least **12 shipments** in the backend with a mix of statuses, so that:
  - The unfiltered list spans more than one page (12 > `PAGE_SIZE` of 10).
  - At least one status value matches fewer than 10 shipments (to test single-page filtered
    view) and at least one matches more than 10 if possible (to test filtered pagination); if the
    seed data can't reach that, filtering to a small subset is enough to validate FR-002/US3.
- One known `trackingNumber` to use for the search scenarios.

## Setup

```bash
npm install
npm run dev
```

Open the app (default `http://localhost:3000`) and navigate to the shipment list.

## Scenario 1 — Browse across pages (US1 / FR-001–FR-004 / SC-001, SC-002)

1. With no filter and no search active, confirm the list shows the first 10 shipments and
   pagination controls are visible with "Página 1 de N" (N > 1).
2. Click "Siguiente". Confirm the displayed records change, the page indicator updates to 2, and
   "Anterior" becomes enabled.
3. Keep clicking "Siguiente" until reaching the last page. Confirm "Siguiente" becomes disabled
   and no records are skipped or duplicated across pages (cross-check tracking numbers seen so
   far against the full seed list).
4. Click "Anterior" back to page 1. Confirm "Anterior" becomes disabled again.

**Pass condition**: every seeded shipment is reachable by paging through, in order, with no
duplicates or gaps (SC-001), and the controls are accurate at every step (SC-002).

## Scenario 2 — Filter resets pagination (US2 / FR-006 / SC-003)

1. From any page > 1, apply a status filter that matches fewer shipments than currently shown.
2. Confirm the list immediately returns to page 1 and the total page count reflects only the
   filtered subset (not the full unfiltered total).
3. Clear the filter. Confirm the list returns to page 1 of the full, unfiltered set again.

**Pass condition**: no intermediate state shows a stale page number or a mix of filtered/
unfiltered totals (SC-003).

## Scenario 3 — Search ignores the active filter (FR-007, Clarifications)

1. Apply a status filter that does **not** match your known test shipment's status.
2. Search by that shipment's tracking number.
3. Confirm the shipment still appears (search bypasses the status filter) and no pagination
   controls are shown (single-result view).
4. Clear the search box. Confirm the list returns to the paginated, filtered view from step 1,
   back on page 1.

**Pass condition**: the search result is never hidden by an unrelated status filter.

## Scenario 4 — Pagination visibility with small result sets (US3 / FR-002)

1. Apply a status filter that matches 10 or fewer shipments (exactly one page).
2. Confirm no pagination controls are rendered.
3. Apply a filter/search that matches zero shipments.
4. Confirm the empty-state message is shown and, again, no pagination controls appear.

**Pass condition**: pagination controls never appear when they would be meaningless.

## Scenario 5 — Out-of-range page recovery (FR-008 — the fix this plan adds)

1. Navigate to the last page of the unfiltered list (e.g., page 3 of 3).
2. Using the backend directly (or another client), delete or otherwise reduce shipments until the
   total count would only support 1 page.
3. Trigger a reload of the current view (e.g., toggle the status filter back to "Todos los
   estados", or navigate away and back).
4. Confirm the list does not show a broken/empty "Página 3 de 1" state — it MUST reset to page 1
   and show valid records (or the empty state, if truly zero remain).

**Pass condition**: the operator is never stuck looking at an out-of-range page (SC-003).

## Scenario 6 — Navigation responsiveness (SC-004)

1. With DevTools' Network tab open, click through several pages in sequence.
2. Confirm each page change results in exactly one request to `GET /api/shipment` and the visible
   table updates without a full-page reload or visible flash of unrelated content.

**Pass condition**: page-to-page navigation feels like a normal list refresh, with no duplicate
or skipped records between adjacent pages.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
npx tsc -b
npx eslint src/components/ShipmentList.tsx
npx vite build
```

All three must complete without new errors.
