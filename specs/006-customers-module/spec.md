# Feature Specification: Customer Management Module

**Feature Branch**: `006-customers-module`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Implementar el módulo de Clientes (Customers) en el frontend,
aprovechando todas las capacidades que ya expone el backend para este módulo: crear cliente
(Individual o Business), listar clientes, ver el detalle de un cliente, editar sus datos, y
desactivarlo/reactivarlo." (full description also specifies: reuse the design experience already
validated in Branches, Employees, and Vehicles — filtered list with dropdown row actions, modals
instead of dedicated routes for create/edit/detail, a shared confirm dialog for
deactivate/reactivate, active/inactive filter; customers come in two immutable subtypes —
Individual and Business — each with their own required fields alongside a shared set of base
fields; read access is available to `BranchManager` and `Operator`, write access to
`BranchManager` only, matching Branches rather than Employees/Vehicles; the sidebar's existing
"Clientes" placeholder, already grouped under the "Comercial" domain group, should become the
entry point.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the customer directory (Priority: P1)

A staff member with read access opens the Customers section and sees a list of customers, and can
narrow it down by customer type and by active/inactive status, so they can quickly find the
customer they're looking for.

**Why this priority**: This is the entry point to the whole module — without a working list, none
of the other capabilities (viewing, editing, deactivating) are reachable. It's also the smallest
independently valuable slice: even read-only, a working directory is useful on its own.

**Independent Test**: Open the Customers section as a user with read access and confirm a list of
active customers appears by default, that applying a type filter narrows the results, and that
switching to "inactive" shows only deactivated customers.

**Acceptance Scenarios**:

1. **Given** a user with read access to Customers, **When** they open the Customers section,
   **Then** they see a list of active customers by default, each row showing the customer's
   relevant display name (their full name if Individual, their business name if Business).
2. **Given** the customer list is open, **When** the user filters by customer type (Individual or
   Business), **Then** only customers of that type are shown.
3. **Given** the customer list is open, **When** the user switches the status filter to
   "inactive", **Then** only deactivated customers are shown.
4. **Given** more customers exist than fit on one page, **When** the user navigates between pages,
   **Then** the list updates to show the corresponding customers without gaps or duplicates.

---

### User Story 2 - View a customer's full details (Priority: P2)

A staff member with read access opens a specific customer and sees their complete information,
including the fields specific to whether they're an Individual or a Business, without needing to
enter edit mode.

**Why this priority**: Builds directly on the directory (US1) to deliver the second most common
need — confirming a customer's details — without yet requiring write access.

**Independent Test**: From the customer list, open an Individual customer's details and confirm
their personal fields are shown; open a Business customer's details and confirm their business
fields are shown instead.

**Acceptance Scenarios**:

1. **Given** an Individual customer exists, **When** a user with read access opens their details,
   **Then** they see the shared fields (email, phone, full address) plus their first name, last
   name, birth date (if set), and government id.
2. **Given** a Business customer exists, **When** a user with read access opens their details,
   **Then** they see the shared fields plus their business name, tax id, legal representative,
   industry (if set), and credit limit (if set).

---

### User Story 3 - Register a new customer (Priority: P3)

A user with write access registers a new customer by choosing whether they're an Individual or a
Business and capturing the fields appropriate to that choice, so the customer is fully usable as
soon as they're created.

**Why this priority**: Growth-enabling but less frequent than browsing/viewing; the module is
still valuable read-only (US1/US2) before this capability exists, so it's ordered after them.

**Independent Test**: As a user with write access, register an Individual customer with all
required fields and confirm they appear in the directory; separately, register a Business customer
and confirm the same.

**Acceptance Scenarios**:

1. **Given** a user is registering a new customer, **When** they choose "Individual" and submit
   the form with all required fields, **Then** the customer is created as an Individual and
   appears in the directory.
2. **Given** a user is registering a new customer, **When** they choose "Business" and submit the
   form with all required fields, **Then** the customer is created as a Business and appears in
   the directory.
3. **Given** the new-customer form is open, **When** the user submits without a required field for
   the chosen type (shared or type-specific), **Then** the system blocks submission and indicates
   what's missing.
4. **Given** the new-customer form is open, **When** the user enters a government id (Individual)
   or a tax id (Business) that doesn't match the expected official format, **Then** the system
   blocks submission and explains the problem before it reaches the server.
5. **Given** the new-customer form is open, **When** the user submits an email, government id, or
   tax id that's already in use by another customer, **Then** the system shows a clear message
   explaining the conflict and the customer is not created.

---

### User Story 4 - Edit an existing customer (Priority: P4)

A user with write access updates a customer's information — shared fields and the fields specific
to their (unchangeable) type — so the directory stays accurate as customer details change over
time.

**Why this priority**: Depends on customers already existing (from US3 or pre-existing data) and
on being able to view them (US2); it's a natural follow-on to registration rather than a separate
concern.

**Independent Test**: Open an existing customer for editing, confirm their type cannot be changed,
change one of their fields, save, and confirm the change is reflected when viewing them again.

**Acceptance Scenarios**:

1. **Given** a user opens an existing customer for editing, **When** the edit form loads, **Then**
   it is pre-filled with that customer's current data, and their type (Individual/Business) is
   shown but cannot be changed.
2. **Given** the edit form is open, **When** the user changes any editable field and saves,
   **Then** the customer's stored data reflects exactly what was submitted, with their type
   unchanged.
3. **Given** the edit form is open, **When** the user submits an email, government id, or tax id
   already in use by a *different* customer, **Then** the system blocks submission and explains
   the conflict.

---

### User Story 5 - Deactivate and reactivate a customer (Priority: P5)

A user with write access deactivates a customer who is no longer active, and can bring them back
later by reactivating them, without losing any of their data.

**Why this priority**: A lifecycle capability that depends on customers already existing; it's the
least frequently used of the five and doesn't block any other capability, so it's last.

**Independent Test**: Deactivate an active customer, confirm they disappear from the default
(active) view but still appear when filtering to "inactive", then reactivate them and confirm they
reappear in the active view with all their original data intact.

**Acceptance Scenarios**:

1. **Given** an active customer, **When** a user with write access deactivates them, **Then** they
   no longer appear in the default (active) customer list, but do appear when filtering to
   "inactive".
2. **Given** an already-inactive customer, **When** a user with write access deactivates them
   again, **Then** the action succeeds without error and they remain inactive (no duplicate
   effect).
3. **Given** an inactive customer, **When** a user with write access reactivates them, **Then**
   they reappear in the default (active) customer list with all of their data unchanged, without
   needing to re-enter any information.

### Edge Cases

- What happens when a user without write access tries to reach the create, edit, or
  deactivate/reactivate actions directly? The system MUST NOT allow the action to complete,
  consistent with their read-only access.
- What happens when a user without any access to this module (read or write) tries to reach any
  part of it? The system MUST NOT allow any of it to be reached.
- What happens when a user opens the details or edit form for a customer that no longer exists
  (e.g., a stale reference)? The system MUST show a clear "not found" state instead of a broken or
  empty screen.
- What happens when two customers are submitted with the same email? The system MUST block the
  second submission and clearly explain the conflict, regardless of the two customers' types or
  active status.
- What happens when two Individual customers are submitted with the same government id, or two
  Business customers with the same tax id? The system MUST block the second submission and clearly
  explain the conflict. A government id and a tax id are never compared against each other — the
  uniqueness check for each is scoped to its own type.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a paginated list of customers to any user with read or write
  access to the Customers module.
- **FR-002**: The customer list MUST default to showing only active customers, and MUST let the
  user switch to viewing only inactive customers.
- **FR-003**: The customer list MUST let the user filter by customer type (Individual or
  Business).
- **FR-004**: System MUST let a user with read access view the full details of a single customer,
  including the fields specific to their type (Individual or Business).
- **FR-005**: System MUST let a user with write access register a new customer as either
  Individual or Business, capturing the shared required fields (email, phone, full address) plus
  the fields required for the chosen type.
- **FR-006**: For Individual customers, system MUST require first name, last name, and a
  government id in the official format, and MUST treat birth date as optional.
- **FR-007**: For Business customers, system MUST require business name, tax id in the official
  format, and legal representative, and MUST treat industry and credit limit as optional; if a
  credit limit is provided, it MUST NOT be negative.
- **FR-008**: System MUST reject registering or updating a customer whose email is already in use
  by any other customer, regardless of type or active status, and MUST clearly explain the
  conflict rather than showing a generic error.
- **FR-009**: System MUST reject registering or updating an Individual customer whose government
  id is already in use by another Individual customer, and MUST reject a Business customer whose
  tax id is already in use by another Business customer — each check scoped only within its own
  type.
- **FR-010**: System MUST let a user with write access edit an existing customer's shared fields
  and their type-specific fields, without ever allowing their type (Individual/Business) to
  change.
- **FR-011**: System MUST let a user with write access deactivate an active customer; deactivating
  an already-inactive customer MUST succeed without error and MUST NOT change its state further.
- **FR-012**: System MUST let a user with write access reactivate a previously deactivated
  customer without requiring them to re-enter data that hasn't changed.
- **FR-013**: System MUST NOT permanently delete a customer record under any circumstance —
  deactivation is the only removal mechanism, and it MUST be reversible.
- **FR-014**: System MUST restrict the create, edit, and deactivate/reactivate actions to users
  with write access; users with only read access MUST still be able to browse the list and view
  details.
- **FR-015**: System MUST restrict every capability of this module to users with at least read
  access; users with neither read nor write access MUST NOT be able to reach any part of it.
- **FR-016**: System MUST make the Customers entry point in the main navigation active and lead to
  this module, replacing its current "coming soon" placeholder state, for every user with at least
  read access, and MUST NOT expose it to users without any access.

### Key Entities

- **Customer**: A person or organization the business ships to or serves — email (unique across
  all customers, active or inactive), phone, full address (street, city, state, zip code,
  country), active/inactive status, creation date, last-updated date, and a type that is fixed for
  the life of the record.
- **Individual customer detail**: The type-specific data for a Customer whose type is Individual —
  first name, last name, optional birth date, and a government id (unique among Individual
  customers only).
- **Business customer detail**: The type-specific data for a Customer whose type is Business —
  business name, tax id (unique among Business customers only), legal representative, optional
  industry, and optional credit limit (never negative).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user with read access can locate a specific known customer (by narrowing with
  filters and paging) in under 30 seconds, for any directory size.
- **SC-002**: 100% of attempts to register or update a customer with a missing required field, a
  malformed government id or tax id, a negative credit limit, or a duplicate email/government
  id/tax id are blocked with a clear explanation before submission succeeds.
- **SC-003**: A deactivated customer can be fully restored to active status, with all of its
  original data and type-specific details intact, 100% of the time.
- **SC-004**: 0 instances of a read-only user successfully completing a create, edit, or
  deactivate/reactivate action, and 0 instances of a user without any module access reaching any
  part of it.
- **SC-005**: After creating, editing, or deactivating/reactivating a customer, the change is
  reflected in the directory list on the very next view, with no stale data shown.

## Assumptions

- **Role access**: read access (browsing the list and viewing details) is available to
  `BranchManager` and `Operator`; write access (create, edit, deactivate/reactivate) is available
  only to `BranchManager`. `SuperAdmin` has the same access as `BranchManager`, consistent with how
  it was clarified for Shipments, Branches, Employees, and Vehicles. This mirrors Branches, not
  Employees/Vehicles, where `Operator` has no access at all.
- **Type is permanent**: a customer's type (Individual or Business) is fixed at creation and
  cannot be changed by editing — this spec does not introduce any mechanism to convert one type to
  the other.
- **Independent uniqueness scopes**: email uniqueness spans every customer regardless of type;
  government id uniqueness and tax id uniqueness are each scoped only to customers of their own
  type — an Individual's government id is never compared against a Business's tax id or vice
  versa.
- **Deactivation is non-destructive**: a deactivated customer's data — shared and type-specific —
  is retained in full and remains viewable (via the inactive filter) — nothing is deleted.
- **Scope boundary**: this feature covers only the Customers module. The one remaining pending
  module (Orders) stays out of scope and keeps its current "coming soon" placeholder state in
  navigation.
