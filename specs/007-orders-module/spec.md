# Feature Specification: Order Management Module

**Feature Branch**: `007-orders-module`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Implementar el módulo de Órdenes (Orders) en el frontend,
aprovechando todas las capacidades que ya expone el backend para este módulo: crear una orden,
listarlas con filtros, ver el detalle de una orden (por id o por número de orden), editar una
orden pendiente, confirmarla, cancelarla, y convertir una orden confirmada en un Shipment." (full
description also specifies: reuse the design experience already validated in Branches, Employees,
Vehicles, and Customers — filtered list with dropdown row actions, modals instead of dedicated
routes for create/edit/detail, a shared confirm dialog for state transitions — adapted to this
module's own lifecycle, since Orders has no active/inactive concept at all; an order moves through
a one-way state lifecycle — Pending → Confirmed → Converted, or Pending → Cancelled — and only
Pending orders can be edited, confirmed, or cancelled, only Confirmed orders can be converted, and
Converted/Cancelled are terminal with no further action available; converting a Confirmed order
produces a Shipment and is restricted to a narrower set of users than the rest of the module; the
sidebar's existing "Órdenes" placeholder should become the entry point.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the order list (Priority: P1)

A staff member with access to the module opens the Orders section and sees a paginated list of
orders, and can narrow it down by status, so they can quickly find the order they're looking for.

**Why this priority**: This is the entry point to the whole module — without a working list, none
of the other capabilities (viewing, editing, confirming, cancelling, converting) are reachable.
It's also the smallest independently valuable slice on its own.

**Independent Test**: Open the Orders section and confirm a list of orders appears, that applying
a status filter narrows the results to only orders in that status, and that paging through more
orders than fit on one page shows the correct set without gaps or duplicates.

**Acceptance Scenarios**:

1. **Given** a user with access to Orders, **When** they open the Orders section, **Then** they
   see a paginated list of orders, most recently created first, each row showing at least the
   order number, customer, status, and service type.
2. **Given** the order list is open, **When** the user filters by status (Pending, Confirmed,
   Converted, or Cancelled), **Then** only orders in that status are shown.
3. **Given** more orders exist than fit on one page, **When** the user navigates between pages,
   **Then** the list updates to show the corresponding orders without gaps or duplicates.

---

### User Story 2 - View an order's full details (Priority: P2)

A staff member opens a specific order — either from the list or by searching for its order
number — and sees its complete information, including recipient, pickup details, declared
dimensions, and current status, without needing to enter edit mode.

**Why this priority**: Builds directly on the list (US1) to deliver the second most common
need — confirming an order's full details — before any state-changing action is introduced.

**Independent Test**: From the order list, open an order's details and confirm every field is
shown; separately, look up an order by typing its order number and confirm the same details
appear.

**Acceptance Scenarios**:

1. **Given** an order exists, **When** a user opens its details from the list, **Then** they see
   its order number, customer, status, service type, pickup type and its related fields (pickup
   address and scheduled time for home pickup, or origin branch for drop-off), recipient
   information, declared weight and dimensions, quoted price, and notes (if any).
2. **Given** a user knows an order's order number, **When** they search for it by that number,
   **Then** the same full details are shown as if opened from the list.
3. **Given** a user searches for an order number that doesn't exist, **When** they submit the
   search, **Then** the system shows a clear "not found" message instead of a broken or empty
   screen.

---

### User Story 3 - Create a new order (Priority: P3)

A user registers a new order by choosing a customer, a service type, a pickup method (with its
related details), a recipient, and the package's declared weight/dimensions and quoted price, so
the order is ready to be reviewed and confirmed.

**Why this priority**: Growth-enabling but the module is still valuable read-only (US1/US2) before
this capability exists, so it's ordered after them.

**Independent Test**: Create an order choosing home pickup and confirm it appears in the list as
Pending with the pickup address and scheduled time shown; separately, create an order choosing
drop-off and confirm it appears with the origin branch shown instead.

**Acceptance Scenarios**:

1. **Given** a user is creating a new order, **When** they choose home pickup, provide a pickup
   address and a future scheduled time, and submit all other required fields, **Then** the order
   is created in Pending status with an automatically assigned order number.
2. **Given** a user is creating a new order, **When** they choose drop-off, select an origin
   branch, and submit all other required fields, **Then** the order is created in Pending status
   with that branch as its origin.
3. **Given** the new-order form is open, **When** the user submits without a required field (base
   or pickup-method-specific), **Then** the system blocks submission and indicates what's missing.
4. **Given** the new-order form is open, **When** the user chooses home pickup but leaves the
   scheduled time in the past, or chooses drop-off without selecting an origin branch, **Then**
   the system blocks submission and explains the problem before it reaches the server.
5. **Given** the new-order form is open, **When** the user enters a declared weight, width,
   height, or length of zero or less, **Then** the system blocks submission and explains the
   problem.

---

### User Story 4 - Edit a pending order (Priority: P4)

A user corrects a still-pending order's details — everything except its customer, which is fixed
at creation — so the order is accurate before it's confirmed.

**Why this priority**: Depends on orders already existing (from US3) and on being able to view
them (US2); it's a natural follow-on to creation rather than a separate concern, and only applies
before an order leaves the Pending status.

**Independent Test**: Open a pending order for editing, confirm its customer cannot be changed,
change one of its other fields, save, and confirm the change is reflected when viewing it again;
separately, confirm the edit action is unavailable for an order that is no longer pending.

**Acceptance Scenarios**:

1. **Given** a pending order, **When** a user opens it for editing, **Then** the edit form is
   pre-filled with its current data and its customer is shown but cannot be changed.
2. **Given** the edit form is open, **When** the user changes any editable field and saves,
   **Then** the order's stored data reflects exactly what was submitted, with its customer
   unchanged.
3. **Given** an order that is Confirmed, Converted, or Cancelled, **When** a user looks at it,
   **Then** no edit action is available for it.

---

### User Story 5 - Confirm a pending order (Priority: P5)

A user reviews a pending order and confirms it, marking it as reviewed and ready to become a
shipment, and locking it against further edits.

**Why this priority**: A lifecycle step that depends on orders already existing; ordered after
create/edit since it's the natural next step once an order is ready, and it directly enables US7
(conversion).

**Independent Test**: Confirm a pending order and verify its status changes to Confirmed, it no
longer offers an edit action, and it becomes eligible for conversion.

**Acceptance Scenarios**:

1. **Given** a pending order, **When** a user confirms it, **Then** its status becomes Confirmed
   and it can no longer be edited or confirmed again.
2. **Given** an order that is already Confirmed, Converted, or Cancelled, **When** a user looks at
   it, **Then** no confirm action is available for it.

---

### User Story 6 - Cancel a pending order (Priority: P6)

A user cancels a pending order that will no longer proceed, understanding that this action is
final and cannot be undone.

**Why this priority**: A lifecycle step of similar weight to confirming, but modeled after it
since cancellation is the less common of the two pending-order outcomes.

**Independent Test**: Cancel a pending order and verify its status changes to Cancelled, it offers
no further actions, and attempting to cancel it again is blocked.

**Acceptance Scenarios**:

1. **Given** a pending order, **When** a user cancels it, **Then** its status becomes Cancelled,
   the order record is kept (not removed), and no further action is available on it.
2. **Given** an order that is already Cancelled, **When** a user attempts to cancel it again,
   **Then** the system blocks the action and explains that only pending orders can be cancelled.
3. **Given** an order that is Confirmed or Converted, **When** a user looks at it, **Then** no
   cancel action is available for it.

---

### User Story 7 - Convert a confirmed order into a shipment (Priority: P7)

A user with the narrower permission required for this step converts a confirmed order into a
shipment, receiving confirmation of the shipment's tracking number, so the order's physical
fulfillment can begin.

**Why this priority**: The module's culminating action — it depends on an order already being
Confirmed (US5) — and is intentionally last since it's restricted to fewer users than every other
capability in this module.

**Independent Test**: Confirm an order, then convert it, and verify the order's status becomes
Converted, a confirmation showing the new shipment's tracking number is displayed, and no further
action is available on the order; separately, confirm that a user without the narrower permission
does not see the convert action at all.

**Acceptance Scenarios**:

1. **Given** a confirmed order, **When** an authorized user converts it, **Then** the order's
   status becomes Converted, a new shipment is created, and the user sees confirmation including
   the shipment's tracking number.
2. **Given** an order that is Pending, Converted, or Cancelled, **When** a user looks at it,
   **Then** no convert action is available for it.
3. **Given** a user without permission to convert orders, **When** they view a confirmed order,
   **Then** no convert action is available to them, even though the order itself is eligible.

### Edge Cases

- What happens when a user without any access to this module tries to reach any part of it? The
  system MUST NOT allow any of it to be reached.
- What happens when a user without permission to convert orders attempts the action directly
  (bypassing the hidden UI control)? The system MUST NOT allow the conversion to complete.
- What happens when a user opens the details or edit form for an order that no longer exists
  (e.g., a stale reference)? The system MUST show a clear "not found" state instead of a broken or
  empty screen.
- What happens when a user attempts to edit, confirm, or cancel an order that has since moved out
  of Pending status (e.g., someone else confirmed it first)? The system MUST block the action and
  clearly explain that the order is no longer in a state that allows it.
- What happens when a user attempts to convert an order that has since moved out of Confirmed
  status? The system MUST block the action and clearly explain that only confirmed orders can be
  converted.
- What happens when a user submits an order with a pickup method's fields that don't match that
  method (e.g., an origin branch provided together with home pickup, or a pickup address provided
  together with drop-off)? The system MUST block submission and explain the conflict.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a paginated list of orders, most recently created first, to any
  user with access to the Orders module.
- **FR-002**: The order list MUST let the user filter by status (Pending, Confirmed, Converted, or
  Cancelled).
- **FR-003**: System MUST let a user view the full details of a single order, including its
  pickup-method-specific fields, either by selecting it from the list or by looking it up with its
  order number.
- **FR-004**: System MUST let a user create a new order by capturing a customer, a service type, a
  pickup method, that method's required fields (pickup address and a future scheduled time for
  home pickup, or an origin branch for drop-off), recipient information, declared weight and
  dimensions (each greater than zero), a quoted price (zero or more), and optional notes.
- **FR-005**: System MUST assign every new order a Pending status and a unique, system-generated
  order number automatically; neither is enterable by the user.
- **FR-006**: System MUST reject creating or updating an order whose pickup-method fields don't
  match the chosen method — home pickup requires a pickup address and a future scheduled time and
  forbids an origin branch; drop-off requires an origin branch and forbids a pickup address and
  scheduled time.
- **FR-007**: System MUST let a user edit a Pending order's fields other than its customer, which
  is fixed at creation and never editable.
- **FR-008**: System MUST NOT allow editing an order that is not Pending, and MUST NOT expose an
  edit action for such an order.
- **FR-009**: System MUST let a user confirm a Pending order, transitioning it to Confirmed and
  making it no longer editable or confirmable again.
- **FR-010**: System MUST NOT allow confirming an order that is not Pending, and MUST NOT expose a
  confirm action for such an order.
- **FR-011**: System MUST let a user cancel a Pending order, transitioning it to Cancelled without
  removing its record.
- **FR-012**: System MUST NOT allow cancelling an order that is not Pending — including an order
  that is already Cancelled — and MUST NOT expose a cancel action for such an order; the system
  MUST clearly explain why the action is unavailable if attempted anyway.
- **FR-013**: System MUST treat Cancelled as a terminal status with no further action available on
  the order.
- **FR-014**: System MUST let a user with the module's narrower permission convert a Confirmed
  order into a shipment, producing a shipment with its own tracking number and transitioning the
  order to Converted.
- **FR-015**: System MUST NOT allow converting an order that is not Confirmed, and MUST NOT expose
  a convert action for such an order.
- **FR-016**: System MUST treat Converted as a terminal status with no further action available on
  the order.
- **FR-017**: System MUST restrict the convert action to users with the module's narrower
  permission; users with only the module's general access MUST still be able to browse, view,
  create, edit pending orders, confirm, and cancel, but MUST NOT see or be able to trigger the
  convert action.
- **FR-018**: System MUST restrict every capability of this module to users with at least the
  module's general access; users without any access MUST NOT be able to reach any part of it.
- **FR-019**: System MUST NOT permanently delete an order record under any circumstance —
  cancellation is a status change, not a removal, and every order (in any status) remains
  viewable.
- **FR-020**: System MUST make the Orders entry point in the main navigation active and lead to
  this module, replacing its current "coming soon" placeholder state, for every user with at least
  the module's general access, and MUST NOT expose it to users without any access.

### Key Entities

- **Order**: A shipping request created on behalf of a customer before any physical pickup
  happens — a unique, system-generated order number; the customer it belongs to (fixed for the
  life of the record); an optional origin branch; a status that moves one-way through
  Pending → Confirmed → Converted or Pending → Cancelled; a service type; a pickup method with its
  related details (either a pickup address and scheduled time, or an origin branch, never both);
  recipient name, phone, and full destination address; declared weight and dimensions; a quoted
  price; optional notes; creation date; and last-updated date.
- **Shipment conversion result**: The outcome of successfully converting a Confirmed order —
  identifies the newly created shipment and its tracking number, shown to the user as confirmation
  that fulfillment can now begin.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can locate a specific known order (by narrowing with the status filter and
  paging, or by looking it up with its order number) in under 30 seconds, for any list size.
- **SC-002**: 100% of attempts to create or update an order with a missing required field, a
  pickup-method field mismatch, a non-positive declared weight/dimension, or a negative quoted
  price are blocked with a clear explanation before submission succeeds.
- **SC-003**: 0 instances of an order being edited, confirmed, or cancelled while outside the
  Pending status, and 0 instances of an order being converted while outside the Confirmed status.
- **SC-004**: 0 instances of a user without the module's narrower permission successfully
  converting an order, and 0 instances of a user without any module access reaching any part of
  it.
- **SC-005**: After creating, editing, confirming, cancelling, or converting an order, the change
  is reflected in the list and in that order's details on the very next view, with no stale data
  shown.
- **SC-006**: Every successful conversion leaves the user able to see the resulting shipment's
  tracking number without having to search for it separately.

## Assumptions

- **Role access**: general access to this module (browsing, viewing, creating, editing pending
  orders, confirming, cancelling) is available to `BranchManager` and `Operator`; the narrower
  permission to convert a confirmed order into a shipment is available only to `BranchManager`.
  `SuperAdmin` has the same access as `BranchManager` for both, consistent with how it was
  clarified for every prior module in this system. This module has no read/write split like
  Branches or Customers — both roles share full access to everything except conversion.
- **No active/inactive concept**: unlike every prior module in this system, an Order is never
  deactivated or reactivated. Its only lifecycle is the one-way status progression described
  above; Converted and Cancelled are both permanent end states.
- **Customer is permanent**: an order's customer is fixed at creation and cannot be changed by
  editing — this spec does not introduce any mechanism to reassign an order to a different
  customer.
- **Non-destructive lifecycle**: no order is ever deleted, regardless of its status; every order
  remains viewable in the list and in its own detail view indefinitely.
- **Scope boundary**: this feature covers only the Orders module — creating an order, progressing
  it through its lifecycle, and producing a shipment on conversion. It does not include building
  any new screen in the Shipments module to consume the resulting shipment; showing the shipment's
  tracking number as confirmation is sufficient. It also does not include any mechanism to reopen,
  undo, or otherwise reverse a Cancelled or Converted order.
