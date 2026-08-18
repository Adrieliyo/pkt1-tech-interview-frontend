# Feature Specification: Shipment List Pagination Display

**Feature Branch**: `001-shipment-pagination-display`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Vamos a hacer que se muestre correctamente el componente reutilizable de Pagination para ShipmentList."

## Clarifications

### Session 2026-08-18

- Q: Cuando la página actual queda fuera de rango (FR-008), ¿el sistema debe llevar al operador a la última página válida o reiniciar a la primera página? → A: Reiniciar siempre a la página 1.
- Q: ¿Cuál debe ser el tamaño de página fijo (cantidad de envíos por página) que use el listado? → A: 5 envíos por página.
- Q: Cuando el operador busca por número de guía, ¿el filtro de estado activo sigue aplicando o la búsqueda lo ignora? → A: La búsqueda ignora el filtro de estado y muestra el envío si existe.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Browse shipments across multiple pages (Priority: P1)

An operator viewing the shipment list needs to move through all existing shipments, not just
the first batch returned by the system, so they can find and act on any shipment regardless of
how many records exist.

**Why this priority**: Without working pagination, shipments beyond the first page are
effectively invisible to the operator — this is the core value the feature must deliver.

**Independent Test**: Seed more shipments than fit on a single page, open the shipment list, and
confirm the operator can move forward and backward through pages and see different records on
each page.

**Acceptance Scenarios**:

1. **Given** there are more shipments than fit on one page, **When** the operator opens the
   shipment list, **Then** pagination controls are visible showing the current page and the
   total number of pages.
2. **Given** the operator is viewing a page that is not the last one, **When** they advance to
   the next page, **Then** the list updates to show the next set of shipments and the displayed
   current page number increases accordingly.
3. **Given** the operator is viewing a page that is not the first one, **When** they go back to
   the previous page, **Then** the list updates to show the prior set of shipments and the
   displayed current page number decreases accordingly.

---

### User Story 2 - Pagination stays consistent with active filters (Priority: P2)

An operator who filters the shipment list by status needs the pagination to reflect only the
matching records, always starting from the first page of that filtered result, so they don't
land on an empty or mismatched page.

**Why this priority**: Filtering is a primary way operators narrow down shipments; pagination
that ignores or mishandles the active filter would show wrong totals or an empty page, breaking
trust in the list.

**Independent Test**: Apply a status filter that matches fewer shipments than the current page
would otherwise show, and confirm the list resets to page 1 with a page count matching only the
filtered records.

**Acceptance Scenarios**:

1. **Given** the operator is on any page of the unfiltered list, **When** they apply a status
   filter, **Then** the list returns to the first page and the total page count reflects only
   shipments matching that status.
2. **Given** a status filter is active, **When** the operator clears the filter, **Then** the
   list returns to the first page and the total page count reflects all shipments again.

---

### User Story 3 - Pagination reflects the true amount of data (Priority: P3)

An operator needs the pagination controls to appear only when there is more than one page of
results, and to disappear or stay inert when the list is short, so the interface doesn't show
misleading or non-functional navigation.

**Why this priority**: Incorrect display of pagination (e.g., showing controls for a single
page, or hiding them when more pages exist) undermines confidence in the data shown, even though
it doesn't block the primary browsing task.

**Independent Test**: Load the list with a data set that fits entirely on one page and confirm no
page navigation is shown; then filter or seed data so multiple pages exist and confirm navigation
appears correctly.

**Acceptance Scenarios**:

1. **Given** all matching shipments fit within a single page, **When** the operator views the
   list, **Then** no page-navigation controls are shown (or they are visibly inert).
2. **Given** the operator is on the first page and there is more than one page of results,
   **Then** the control for moving to a previous page is disabled.
3. **Given** the operator is on the last page, **Then** the control for moving to the next page
   is disabled.

### Edge Cases

- What happens when the operator is on a page beyond the last valid page (e.g., after a filter
  change reduces the total record count below the current page)? The list MUST reset to the
  first page rather than showing an empty page with no way back.
- What happens when there are zero matching shipments (empty list or no search match)? Pagination
  controls MUST NOT be shown, and the empty state message MUST remain the only feedback.
- What happens when the total number of shipments changes between page loads (e.g., a new
  shipment is created while the operator is browsing)? The page count MUST reflect the current
  total the next time the list is refreshed, without leaving the operator on a now-invalid page.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The shipment list MUST display pagination controls (current page indicator, total
  page count, and next/previous navigation) whenever the active result set spans more than one
  page.
- **FR-002**: The shipment list MUST hide or visibly disable pagination controls when the active
  result set fits within a single page or is empty.
- **FR-003**: Operators MUST be able to move to the next page and to the previous page using the
  pagination controls, with the list content updating to match the selected page.
- **FR-004**: The "previous" control MUST be disabled while on the first page, and the "next"
  control MUST be disabled while on the last page.
- **FR-005**: The total page count and current page indicator MUST reflect the true total number
  of matching shipments, not only the records currently loaded in the browser.
- **FR-006**: Changing the active status filter MUST reset the list to the first page of the
  newly filtered result set.
- **FR-007**: Performing a tracking-number search MUST reset the list to the first page of the
  search result set. The search MUST ignore the active status filter and show the matching
  shipment if it exists, regardless of its status.
- **FR-008**: If the current page becomes invalid after a filter or data change (e.g., it now
  exceeds the total number of pages), the system MUST reset to the first page automatically
  rather than displaying a broken or empty page.
- **FR-009**: The shipment list MUST show exactly 5 shipments per page.

### Key Entities

- **Shipment**: An individual shipment record (tracking number, recipient, status, creation
  date) shown as one row in the list.
- **Page metadata**: The current page number, the page size, and the total count of shipments
  matching the active filter/search — used to compute how many pages exist and to drive the
  pagination controls.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Operators can reach every shipment in the system by paging through the list alone,
  for any data set size, without needing an external tool or direct database access.
- **SC-002**: Pagination controls appear correctly (visible with accurate page counts) in 100% of
  cases where more than one page of matching results exists, verified across at least three
  different result-set sizes (e.g., single page, a few pages, many pages).
- **SC-003**: After changing a filter or performing a search, the operator always lands on a
  valid, non-empty first page of the new result set (when matching records exist) — zero
  instances of landing on a stale or out-of-range page.
- **SC-004**: Navigation between pages updates the visible shipment records with no more delay
  than a normal list refresh, and never leaves the operator looking at duplicate or skipped
  records between adjacent pages.

## Assumptions

- The backend is the source of truth for how many shipments exist and how they are split into
  pages; the frontend does not need to compute totals from a fully-loaded local data set.
- Page size is fixed at 5 shipments per page and is not user-configurable for this feature.
- Tracking-number search is treated as producing its own single result set (typically one match
  or none) rather than being merged into the regular paginated browsing flow, and is not
  constrained by the active status filter.
- "Filter" in this spec refers to the existing shipment status filter already present in the
  shipment list.
