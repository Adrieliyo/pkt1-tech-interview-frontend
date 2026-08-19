# Feature Specification: Branch Management Module

**Feature Branch**: `003-branches-module`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Implementar el módulo de Sucursales (Branches) en el frontend,
aprovechando todas las capacidades que ya expone el backend para este módulo: crear sucursal,
listar sucursales, ver el detalle de una sucursal, editar sus datos, asignar/editar su horario
semanal, y desactivarla." (full description also specifies: read access for BranchManager and
Operator; create/edit/deactivate restricted to BranchManager; weekly schedule assignment is part
of the create and edit flows, not a separate action; no dedicated "reactivate" action — reactivating
a branch happens through the same edit flow; the sidebar's existing "Sucursales" placeholder should
become the entry point.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the branch directory (Priority: P1)

A staff member with read access opens the Branches section and sees a list of branches, and can
narrow it down by branch type and by active/inactive status, so they can quickly find the branch
they're looking for.

**Why this priority**: This is the entry point to the whole module — without a working list,
none of the other capabilities (viewing, editing, deactivating) are reachable. It's also the
smallest independently valuable slice: even read-only, a working directory is useful on its own.

**Independent Test**: Open the Branches section as a user with read access and confirm a list of
branches appears, that applying a type filter narrows the results, and that switching between
"active" and "inactive" shows the corresponding branches.

**Acceptance Scenarios**:

1. **Given** a user with read access to Branches, **When** they open the Branches section,
   **Then** they see a list of active branches by default.
2. **Given** the branch list is open, **When** the user filters by a specific branch type,
   **Then** only branches of that type are shown.
3. **Given** the branch list is open, **When** the user switches the status filter to
   "inactive", **Then** only deactivated branches are shown.
4. **Given** more branches exist than fit on one page, **When** the user navigates between
   pages, **Then** the list updates to show the corresponding branches without gaps or
   duplicates.

---

### User Story 2 - View a branch's full details (Priority: P2)

A staff member with read access opens a specific branch and sees its complete information,
including its weekly schedule for all seven days, without needing to enter edit mode.

**Why this priority**: Builds directly on the directory (US1) to deliver the second most common
need — confirming a branch's details and hours — without yet requiring write access.

**Independent Test**: From the branch list, open a branch's details and confirm all of its data
(including all seven days of its weekly schedule) is visible.

**Acceptance Scenarios**:

1. **Given** a branch exists, **When** a user with read access opens its details, **Then** they
   see its name, type, full address, optional contact phone, coordinates (if set), active status,
   and creation date.
2. **Given** a branch's details are open, **When** the user looks at its weekly schedule,
   **Then** all seven days of the week are shown, each either marked closed or showing its
   opening and closing time.

---

### User Story 3 - Create a new branch (Priority: P3)

A user with write access registers a new branch by entering its information and setting its
weekly operating schedule for all seven days in the same step, so the branch is fully usable as
soon as it's created.

**Why this priority**: Growth-enabling but less frequent than browsing/viewing; the module is
still valuable read-only (US1/US2) before this capability exists, so it's ordered after them.

**Independent Test**: As a user with write access, fill out the new-branch form including a
complete seven-day schedule, submit it, and confirm the new branch appears in the directory with
exactly the data and schedule entered.

**Acceptance Scenarios**:

1. **Given** a user with write access is creating a new branch, **When** they submit the form
   with all required fields and a complete seven-day schedule, **Then** the branch is created and
   appears in the directory.
2. **Given** the new-branch form is open, **When** the user tries to submit without providing a
   schedule entry for every day of the week, **Then** the system blocks submission and indicates
   which days are missing.
3. **Given** the new-branch form is open, **When** the user marks a day as closed, **Then** that
   day's opening/closing time inputs are not required (and are not sent as data for that day).
4. **Given** the new-branch form is open, **When** the user marks a day as open but leaves the
   opening or closing time empty, or sets a closing time at or before the opening time, **Then**
   the system blocks submission and explains the problem for that day.

---

### User Story 4 - Edit an existing branch (Priority: P4)

A user with write access updates a branch's information and/or its weekly schedule, so the
directory stays accurate as branch details change over time.

**Why this priority**: Depends on branches already existing (from US3 or pre-existing data) and
on being able to view them (US2); it's a natural follow-on to creation rather than a separate
concern.

**Independent Test**: Open an existing branch for editing, change one of its fields and one day
of its schedule, save, and confirm both changes are reflected when viewing the branch again.

**Acceptance Scenarios**:

1. **Given** a user with write access opens an existing branch for editing, **When** the edit
   form loads, **Then** it is pre-filled with that branch's current data and full seven-day
   schedule.
2. **Given** the edit form is open, **When** the user changes any field or any day's schedule and
   saves, **Then** the branch's stored data and schedule reflect exactly what was submitted.
3. **Given** the edit form is open, **When** the user submits an incomplete or invalid schedule
   (same rules as creation: exactly seven days, no duplicates, closed days without times, open
   days with valid times), **Then** the system blocks submission and explains the problem.

---

### User Story 5 - Deactivate (and later reactivate) a branch (Priority: P5)

A user with write access deactivates a branch that is no longer operating, and can bring it back
later by editing it again, without losing any of its data or schedule history.

**Why this priority**: A lifecycle capability that depends on branches already existing; it's the
least frequently used of the five and doesn't block any other capability, so it's last.

**Independent Test**: Deactivate an active branch, confirm it disappears from the default (active)
view of the directory but still appears when filtering to "inactive", then edit it to reactivate
it and confirm it reappears in the active view with all its original data intact.

**Acceptance Scenarios**:

1. **Given** an active branch, **When** a user with write access deactivates it, **Then** it no
   longer appears in the default (active) branch list, but does appear when filtering to
   "inactive".
2. **Given** an already-inactive branch, **When** a user with write access deactivates it again,
   **Then** the action succeeds without error and the branch remains inactive (no duplicate
   effect).
3. **Given** an inactive branch, **When** a user with write access edits it and marks it active
   again, **Then** it reappears in the default (active) branch list with all of its data and
   schedule unchanged.

### Edge Cases

- What happens when a user without write access tries to reach the create, edit, or deactivate
  actions directly? The system MUST NOT allow the action to complete, consistent with their
  read-only access.
- What happens when a user opens the details or edit form for a branch that no longer exists
  (e.g., a stale link)? The system MUST show a clear "not found" state instead of a broken or
  empty screen.
- What happens when two schedule entries are submitted for the same day of the week? The system
  MUST block submission and indicate the duplicate.
- What happens when a branch has no phone number or no coordinates set? These are optional —
  the system MUST display them as absent rather than showing a placeholder as if they were
  missing data entry.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a paginated list of branches to any user with read or write
  access to the Branches module.
- **FR-002**: The branch list MUST default to showing only active branches, and MUST let the
  user switch to viewing only inactive branches.
- **FR-003**: The branch list MUST let the user filter by branch type.
- **FR-004**: System MUST let a user with read access view the full details of a single branch,
  including its complete seven-day weekly schedule.
- **FR-005**: System MUST let a user with write access create a new branch by providing its
  required information (name, type, address, city, state, zip code) and a complete seven-day
  weekly schedule in the same action; phone number and geographic coordinates are optional.
- **FR-006**: System MUST require exactly one schedule entry per day of the week (seven total,
  no duplicates, no day missing) before a branch can be created or updated.
- **FR-007**: For each schedule entry, the system MUST require it to be marked either "closed"
  (with no opening/closing time) or "open" with both an opening and a closing time where the
  closing time is strictly after the opening time.
- **FR-008**: System MUST let a user with write access edit an existing branch's information and
  full weekly schedule, replacing the previous values with the newly submitted ones.
- **FR-009**: System MUST let a user with write access deactivate an active branch; deactivating
  an already-inactive branch MUST succeed without error and MUST NOT change its state further.
- **FR-010**: System MUST let a user with write access reactivate a previously deactivated branch
  by editing it and marking it active again; this MUST NOT be a separate action from editing, and
  MUST NOT require re-entering data that hasn't changed.
- **FR-011**: System MUST NOT permanently delete a branch or its schedule under any circumstance
  — deactivation is the only removal mechanism, and it MUST be reversible.
- **FR-012**: System MUST restrict the create, edit, and deactivate actions to users with write
  access; users with only read access MUST still be able to browse the list and view details.
- **FR-013**: System MUST make the Branches entry point in the main navigation active and lead to
  this module, replacing its current "coming soon" placeholder state.

### Key Entities

- **Branch**: A physical or operational location in the network — name, type (categorizes what
  kind of location it is), address (street, city, state, zip code), optional phone number,
  optional geographic coordinates, active/inactive status, creation date, and its weekly
  schedule.
- **Weekly Schedule Entry**: One day's operating hours for a branch — which day of the week,
  whether the branch is closed that day, and (when not closed) its opening and closing time. A
  branch always has exactly seven of these, one per day, as a single unit tied to that branch's
  create/edit action rather than managed independently.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user with read access can locate a specific known branch (by narrowing with
  filters and paging) in under 30 seconds, for any directory size.
- **SC-002**: 100% of attempts to create or update a branch with an incomplete or invalid weekly
  schedule (missing a day, duplicate day, closed day with times, open day with missing/invalid
  times) are blocked with a clear explanation before submission succeeds.
- **SC-003**: A deactivated branch can be fully restored to active status, with all of its
  original data and schedule intact, 100% of the time.
- **SC-004**: 0 instances of a read-only user successfully completing a create, edit, or
  deactivate action.
- **SC-005**: After creating or editing a branch, the change is reflected in the branch's detail
  view and in the directory list on the very next view, with no stale data shown.

## Assumptions

- **Role access**: read access (browsing the list and viewing details) is available to
  `BranchManager` and `Operator`; write access (create, edit, deactivate) is available only to
  `BranchManager`. `SuperAdmin` has the same access as `BranchManager` for this module, consistent
  with how it was clarified for the Shipments module.
- **No standalone schedule action**: assigning or changing a branch's weekly schedule is always
  part of the create or edit action for that branch — there is no independent "set schedule"
  capability, and this spec does not introduce one.
- **No separate reactivation action**: bringing a deactivated branch back to active status is
  done through the same edit capability as any other data change (US4), not a distinct "activate"
  action.
- **Deactivation is non-destructive**: a deactivated branch and its schedule are retained in full
  and remain viewable (via the inactive filter) — nothing is deleted.
- **Scope boundary**: this feature covers only the Branches module. Other pending modules
  (Customers, Employees, Orders, Vehicles) remain out of scope and keep their current
  "coming soon" placeholder state in navigation.
