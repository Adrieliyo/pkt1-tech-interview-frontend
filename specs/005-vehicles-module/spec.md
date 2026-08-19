# Feature Specification: Vehicle Fleet Management Module

**Feature Branch**: `005-vehicles-module`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Implementar el módulo de Vehículos (Vehicles) en el frontend,
aprovechando todas las capacidades que ya expone el backend para este módulo: crear vehículo,
listar vehículos, ver el detalle de un vehículo, editar sus datos (incluida la reasignación de
sucursal), y desactivarlo/reactivarlo." (full description also specifies: reuse the design
experience already validated in Branches and Employees — filtered list with dropdown row actions,
modals instead of dedicated routes for create/edit/detail, a shared confirm dialog for
deactivate/reactivate, and — unlike how Employees was first built — an active/inactive toggle on
the list from day one; only `BranchManager` has any access at all — `Operator` has none, matching
Employees rather than Branches; the sidebar's existing "Vehículos" placeholder, already grouped
under the "Operaciones" domain group, should become the entry point.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the vehicle fleet directory (Priority: P1)

A branch manager opens the Vehicles section and sees a list of vehicles, and can narrow it down
by branch and by active/inactive status, so they can quickly find the vehicle they're looking for.

**Why this priority**: This is the entry point to the whole module — without a working list, none
of the other capabilities (viewing, editing, deactivating) are reachable. It's also the smallest
independently valuable slice: even read-only, a working directory is useful on its own.

**Independent Test**: Open the Vehicles section as a user with access and confirm a list of
vehicles appears, that applying a branch filter narrows the results, and that switching between
"active" and "inactive" shows the corresponding vehicles.

**Acceptance Scenarios**:

1. **Given** a user with access to Vehicles, **When** they open the Vehicles section, **Then**
   they see a list of active vehicles by default.
2. **Given** the vehicle list is open, **When** the user filters by a specific branch, **Then**
   only vehicles assigned to that branch are shown.
3. **Given** the vehicle list is open, **When** the user switches the status filter to
   "inactive", **Then** only deactivated vehicles are shown.
4. **Given** more vehicles exist than fit on one page, **When** the user navigates between pages,
   **Then** the list updates to show the corresponding vehicles without gaps or duplicates.

---

### User Story 2 - View a vehicle's full details (Priority: P2)

A branch manager opens a specific vehicle and sees its complete information, without needing to
enter edit mode.

**Why this priority**: Builds directly on the directory (US1) to deliver the second most common
need — confirming a vehicle's details — without yet requiring a write action.

**Independent Test**: From the vehicle list, open a vehicle's details and confirm all of its data
is visible.

**Acceptance Scenarios**:

1. **Given** a vehicle exists, **When** a user with access opens its details, **Then** they see
   its plate, type, brand, model, year, maximum load capacity, assigned branch, active status,
   and creation date.

---

### User Story 3 - Register a new vehicle (Priority: P3)

A branch manager registers a new vehicle by entering its information and assigning it to an
active branch, so the vehicle is fully usable as part of the fleet as soon as it's created.

**Why this priority**: Growth-enabling but less frequent than browsing/viewing; the module is
still valuable read-only (US1/US2) before this capability exists, so it's ordered after them.

**Independent Test**: As a user with access, fill out the new-vehicle form with all required
fields, submit it, and confirm the new vehicle appears in the directory with exactly the data
entered.

**Acceptance Scenarios**:

1. **Given** a user is registering a new vehicle, **When** they submit the form with all required
   fields and a valid, active branch assignment, **Then** the vehicle is created and appears in
   the directory.
2. **Given** the new-vehicle form is open, **When** the user tries to submit without a required
   field (plate, type, brand, model, or maximum load capacity), **Then** the system blocks
   submission and indicates what's missing.
3. **Given** the new-vehicle form is open, **When** the user submits a plate that is already in
   use by another vehicle (active or inactive), **Then** the system shows a clear message
   explaining the conflict and the vehicle is not created.
4. **Given** the new-vehicle form is open, **When** the user enters a manufacturing year in the
   future or a maximum load capacity of zero or less, **Then** the system blocks submission and
   explains the problem.

---

### User Story 4 - Edit an existing vehicle (Priority: P4)

A branch manager updates a vehicle's information — including reassigning its branch — so the
fleet directory stays accurate as vehicle details change over time.

**Why this priority**: Depends on vehicles already existing (from US3 or pre-existing data) and
on being able to view them (US2); it's a natural follow-on to registration rather than a separate
concern.

**Independent Test**: Open an existing vehicle for editing, change one of its fields (including
its branch), save, and confirm the change is reflected when viewing the vehicle again.

**Acceptance Scenarios**:

1. **Given** a user opens an existing vehicle for editing, **When** the edit form loads, **Then**
   it is pre-filled with that vehicle's current data.
2. **Given** the edit form is open, **When** the user changes any field — including its branch —
   and saves, **Then** the vehicle's stored data reflects exactly what was submitted.
3. **Given** the edit form is open, **When** the user submits a plate already in use by a
   different vehicle, **Then** the system blocks submission and explains the conflict.

---

### User Story 5 - Deactivate and reactivate a vehicle (Priority: P5)

A branch manager deactivates a vehicle that is no longer operating, and can bring it back later
by reactivating it, without losing any of its data.

**Why this priority**: A lifecycle capability that depends on vehicles already existing; it's the
least frequently used of the five and doesn't block any other capability, so it's last.

**Independent Test**: Deactivate an active vehicle, confirm it disappears from the default
(active) view of the directory but still appears when filtering to "inactive", then reactivate it
and confirm it reappears in the active view with all its original data intact.

**Acceptance Scenarios**:

1. **Given** an active vehicle, **When** a user deactivates it, **Then** it no longer appears in
   the default (active) vehicle list, but does appear when filtering to "inactive".
2. **Given** an already-inactive vehicle, **When** a user deactivates it again, **Then** the
   action succeeds without error and the vehicle remains inactive (no duplicate effect).
3. **Given** an inactive vehicle, **When** a user reactivates it, **Then** it reappears in the
   default (active) vehicle list with all of its data unchanged, without needing to re-enter any
   information.

### Edge Cases

- What happens when a user without access to this module tries to reach any part of it (list,
  detail, create, edit, deactivate/reactivate)? The system MUST NOT allow any of it to be reached
  or completed — this includes users who have read access to other modules (e.g. `Operator`'s
  read-only access to Branches does not extend here, matching how it doesn't extend to Employees
  either).
- What happens when a user opens the details or edit form for a vehicle that no longer exists
  (e.g., a stale reference)? The system MUST show a clear "not found" state instead of a broken or
  empty screen.
- What happens when a user tries to assign a vehicle to a branch that isn't currently active? The
  system MUST reject creating or editing a vehicle with that branch assignment.
- What happens when two vehicles are submitted with the same plate? The system MUST block the
  second submission and clearly explain the conflict, whether the first vehicle is active or
  inactive.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a paginated list of vehicles to any user with access to the
  Vehicles module.
- **FR-002**: The vehicle list MUST default to showing only active vehicles, and MUST let the user
  switch to viewing only inactive vehicles.
- **FR-003**: The vehicle list MUST let the user filter by branch.
- **FR-004**: System MUST let a user with access view the full details of a single vehicle,
  including its plate, type, brand, model, year, maximum load capacity, and assigned branch.
- **FR-005**: System MUST let a user with access register a new vehicle by providing its required
  information (plate, type, brand, model, year, maximum load capacity) and an active branch
  assignment.
- **FR-006**: System MUST reject registering or updating a vehicle with a manufacturing year in
  the future, or a maximum load capacity that is zero or negative.
- **FR-007**: System MUST reject creating or updating a vehicle with a branch assignment that does
  not correspond to a currently active branch.
- **FR-008**: System MUST reject creating or updating a vehicle whose plate is already in use by
  any other vehicle record, active or inactive, and MUST clearly explain the conflict rather than
  showing a generic error.
- **FR-009**: System MUST let a user with access edit an existing vehicle's information, including
  reassigning its branch, replacing the previous values with the newly submitted ones.
- **FR-010**: System MUST let a user with access deactivate an active vehicle; deactivating an
  already-inactive vehicle MUST succeed without error and MUST NOT change its state further.
- **FR-011**: System MUST let a user with access reactivate a previously deactivated vehicle
  without requiring them to re-enter data that hasn't changed.
- **FR-012**: System MUST NOT permanently delete a vehicle record under any circumstance —
  deactivation is the only removal mechanism, and it MUST be reversible.
- **FR-013**: System MUST restrict every capability of this module — browsing, viewing, creating,
  editing, and deactivating/reactivating — to users with access; all other users MUST NOT be able
  to reach any part of it, including users who have read-only access to other modules.
- **FR-014**: System MUST make the Vehicles entry point in the main navigation active and lead to
  this module, replacing its current "coming soon" placeholder state, and MUST NOT expose this
  entry point to users without access to the module.

### Key Entities

- **Vehicle**: A unit in the fleet — plate (unique across all vehicles, active or inactive), type
  (categorizes what kind of vehicle it is), brand, model, manufacturing year, maximum load
  capacity, active/inactive status, the branch it's assigned to, and creation date.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can locate a specific known vehicle (by narrowing with filters and paging) in
  under 30 seconds, for any directory size.
- **SC-002**: 100% of attempts to register or update a vehicle with a missing required field, an
  invalid year, a non-positive load capacity, an inactive/nonexistent branch, or a duplicate plate
  are blocked with a clear explanation before submission succeeds.
- **SC-003**: A deactivated vehicle can be fully restored to active status, with all of its
  original data intact, 100% of the time.
- **SC-004**: 0 instances of a user without access to this module successfully reaching any of its
  screens or actions.
- **SC-005**: After creating, editing, or deactivating/reactivating a vehicle, the change is
  reflected in the directory list on the very next view, with no stale data shown.

## Assumptions

- **Role access**: every capability of this module (browsing, viewing, creating, editing,
  deactivating/reactivating) is available only to `BranchManager`. `SuperAdmin` has the same
  access, consistent with how it was clarified for Shipments, Branches, and Employees. `Operator`
  has no access at all to this module, matching Employees rather than Branches — this is a
  deliberate, backend-verified characteristic, not an oversight.
- **Active/inactive browsing works like Branches**: unlike how Employees originally shipped, this
  module's directory has a working active/inactive toggle from the start; if the underlying
  listing capability doesn't yet support filtering to inactive records, enabling that support is
  part of delivering this module, not a follow-up fix.
- **No vehicle-to-driver relationship**: this module does not track or expose which employee (if
  any) is assigned to drive a given vehicle — that relationship does not exist in the system today
  and is out of scope for this feature.
- **Scope boundary**: this feature covers only the Vehicles module. Other pending modules
  (Customers, Orders) remain out of scope and keep their current "coming soon" placeholder state
  in navigation.
