# Feature Specification: Employee Management Module

**Feature Branch**: `004-employees-module`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Implementar el módulo de Empleados (Employees) en el frontend,
aprovechando todas las capacidades que ya expone el backend para este módulo: crear empleado,
listar empleados, ver el detalle de un empleado, editar sus datos (incluida la reasignación de
sucursal y de rol), y desactivarlo." (full description also specifies: reuse the design experience
already validated in the Branches module — filtered list with dropdown row actions, modals instead
of dedicated routes for create/edit/detail, a shared confirm dialog for deactivation; unlike
Branches, only `BranchManager` has any access at all — `Operator` has none, not even read; the
employee list only ever shows active employees, with no active/inactive toggle; the sidebar's
existing "Empleados" placeholder should become the entry point.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the active employee directory (Priority: P1)

A branch manager opens the Employees section and sees a list of active employees, and can narrow
it down by branch and by role, so they can quickly find the employee they're looking for.

**Why this priority**: This is the entry point to the whole module — without a working list, none
of the other capabilities (viewing, editing, deactivating) are reachable. It's also the smallest
independently valuable slice: even read-only, a working directory is useful on its own.

**Independent Test**: Open the Employees section as a user with access and confirm a list of
active employees appears, that applying a branch filter narrows the results, and that applying a
role filter further narrows them.

**Acceptance Scenarios**:

1. **Given** a user with access to Employees, **When** they open the Employees section, **Then**
   they see a list of active employees.
2. **Given** the employee list is open, **When** the user filters by a specific branch, **Then**
   only employees assigned to that branch are shown.
3. **Given** the employee list is open, **When** the user filters by a specific role, **Then**
   only employees with that role are shown.
4. **Given** more employees exist than fit on one page, **When** the user navigates between pages,
   **Then** the list updates to show the corresponding employees without gaps or duplicates.

---

### User Story 2 - View an employee's full details (Priority: P2)

A branch manager opens a specific employee and sees their complete information, without needing
to enter edit mode.

**Why this priority**: Builds directly on the directory (US1) to deliver the second most common
need — confirming an employee's details — without yet requiring a write action.

**Independent Test**: From the employee list, open an employee's details and confirm all of their
data is visible.

**Acceptance Scenarios**:

1. **Given** an employee exists, **When** a user with access opens their details, **Then** they
   see their full name, email, optional phone, role, employee number, assigned branch, hire date,
   active status, and creation date.

---

### User Story 3 - Create a new employee (Priority: P3)

A branch manager registers a new employee by entering their information, assigning them to an
active branch and a role, so the employee is fully usable as soon as they're created.

**Why this priority**: Growth-enabling but less frequent than browsing/viewing; the module is
still valuable read-only (US1/US2) before this capability exists, so it's ordered after them.

**Independent Test**: As a user with access, fill out the new-employee form with all required
fields, submit it, and confirm the new employee appears in the directory with exactly the data
entered.

**Acceptance Scenarios**:

1. **Given** a user is creating a new employee, **When** they submit the form with all required
   fields and a valid, active branch assignment, **Then** the employee is created and appears in
   the directory.
2. **Given** the new-employee form is open, **When** the user tries to submit without a required
   field (first name, last name, email, role, employee number, or hire date), **Then** the system
   blocks submission and indicates what's missing.
3. **Given** the new-employee form is open, **When** the user submits an email or employee number
   that is already in use by another employee (active or inactive), **Then** the system shows a
   clear message explaining the conflict and the employee is not created.

---

### User Story 4 - Edit an existing employee (Priority: P4)

A branch manager updates an employee's information — including reassigning their branch or role —
so the directory stays accurate as employee details change over time.

**Why this priority**: Depends on employees already existing (from US3 or pre-existing data) and
on being able to view them (US2); it's a natural follow-on to creation rather than a separate
concern.

**Independent Test**: Open an existing employee for editing, change one of their fields (including
their branch or role), save, and confirm the change is reflected when viewing the employee again.

**Acceptance Scenarios**:

1. **Given** a user opens an existing employee for editing, **When** the edit form loads, **Then**
   it is pre-filled with that employee's current data.
2. **Given** the edit form is open, **When** the user changes any field — including branch or
   role — and saves, **Then** the employee's stored data reflects exactly what was submitted.
3. **Given** the edit form is open, **When** the user submits an email or employee number already
   in use by a different employee, **Then** the system blocks submission and explains the
   conflict.

---

### User Story 5 - Deactivate an employee (Priority: P5)

A branch manager deactivates an employee who is no longer active, understanding that once
deactivated, the employee will no longer appear in the directory.

**Why this priority**: A lifecycle capability that depends on employees already existing; it's the
least frequently used of the five and doesn't block any other capability, so it's last.

**Independent Test**: Deactivate an active employee and confirm they no longer appear in the
directory, while their record remains fully intact and reachable if their identity is already
known (e.g., immediately after deactivating them in the same session).

**Acceptance Scenarios**:

1. **Given** an active employee, **When** a user deactivates them, **Then** they no longer appear
   in the directory, and the system clearly communicates that this happened as a result of the
   action (not as an unexplained disappearance).
2. **Given** an already-inactive employee (reached by an id already known to the user, e.g. right
   after deactivating them), **When** a user deactivates them again, **Then** the action succeeds
   without error and the employee remains inactive.

### Edge Cases

- What happens when a user without access to this module tries to reach any part of it (list,
  detail, create, edit, deactivate)? The system MUST NOT allow any of it to be reached or
  completed — this includes users who have read access to other modules (e.g. `Operator`'s
  read-only access to Branches does not extend here).
- What happens when a user opens the details or edit form for an employee that no longer exists
  (e.g., a stale reference)? The system MUST show a clear "not found" state instead of a broken or
  empty screen.
- What happens when the branch assigned to an employee is later deactivated? The employee record
  itself is unaffected; assigning that employee's branch to a *different* active branch is
  possible through editing, but the system MUST NOT allow *creating or editing* an employee with
  a branch that isn't currently active.
- What happens once an employee is deactivated and no longer listed? There is no directory-based
  way to find them again — the system MUST NOT attempt to work around this by inventing a way to
  browse inactive employees; this is an accepted limitation of this module, distinct from the
  Branches module where inactive records remain browsable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display a paginated list of active employees to any user with access to
  the Employees module. The list MUST NOT offer a way to view inactive employees — none exists.
- **FR-002**: The employee list MUST let the user filter by branch.
- **FR-003**: The employee list MUST let the user filter by role.
- **FR-004**: System MUST let a user with access view the full details of a single employee,
  including their assigned branch, role, employee number, and hire date.
- **FR-005**: System MUST let a user with access create a new employee by providing their required
  information (first name, last name, email, role, employee number, hire date, and an active
  branch assignment); phone number is optional.
- **FR-006**: System MUST require the email address to be in a valid email format before an
  employee can be created or updated.
- **FR-007**: System MUST reject creating or updating an employee with a branch assignment that
  does not correspond to a currently active branch.
- **FR-008**: System MUST reject creating or updating an employee whose email or employee number
  is already in use by any other employee record, active or inactive, and MUST clearly explain
  the conflict rather than showing a generic error.
- **FR-009**: System MUST let a user with access edit an existing employee's information,
  including reassigning their branch and/or role, replacing the previous values with the newly
  submitted ones.
- **FR-010**: System MUST let a user with access deactivate an active employee; deactivating an
  already-inactive employee MUST succeed without error and MUST NOT change its state further.
- **FR-011**: System MUST NOT permanently delete an employee record under any circumstance —
  deactivation is the only removal mechanism.
- **FR-012**: System MUST NOT provide any mechanism to browse or search for inactive employees;
  after deactivation, an employee is only reachable if a reference to their identity already
  exists outside the directory.
- **FR-013**: System MUST restrict every capability of this module — browsing, viewing, creating,
  editing, and deactivating — to users with access; all other users MUST NOT be able to reach any
  part of it, including users who have read-only access to other modules.
- **FR-014**: System MUST make the Employees entry point in the main navigation active and lead to
  this module, replacing its current "coming soon" placeholder state, and MUST NOT expose this
  entry point to users without access to the module.

### Key Entities

- **Employee**: A person staffing the operation — first and last name, email (unique across all
  employees, active or inactive), optional phone number, role (categorizes their function),
  employee number (unique across all employees, active or inactive), hire date, active/inactive
  status, the branch they're assigned to, creation date, and last-updated date.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can locate a specific known active employee (by narrowing with filters and
  paging) in under 30 seconds, for any directory size.
- **SC-002**: 100% of attempts to create or update an employee with a missing required field, an
  invalid email format, an inactive/nonexistent branch, or a duplicate email/employee number are
  blocked with a clear explanation before submission succeeds.
- **SC-003**: 0 instances of a user without access to this module successfully reaching any of its
  screens or actions.
- **SC-004**: After creating, editing, or deactivating an employee, the change is reflected in the
  directory list on the very next view, with no stale data shown.

## Assumptions

- **Role access**: every capability of this module (browsing, viewing, creating, editing,
  deactivating) is available only to `BranchManager`. `SuperAdmin` has the same access, consistent
  with how it was clarified for the Shipments and Branches modules. `Operator` has no access at
  all to this module, unlike Branches where it had read access — this is a deliberate,
  backend-verified difference, not an oversight.
- **No inactive browsing**: unlike Branches, this module's directory has no active/inactive
  toggle, because the underlying listing capability only ever returns active records. This is
  treated as an accepted characteristic of the module, not a gap to fill with a workaround.
- **Reactivation without browsing**: bringing a deactivated employee back to active status is done
  through the same edit capability as any other data change, but — unlike Branches — there is no
  directory path to reach an already-inactive employee to do so; this is only practically possible
  when the user already has a way to identify that employee (e.g., immediately after deactivating
  them in the same session). This spec does not introduce a workaround for this limitation.
- **Deactivation is non-destructive**: a deactivated employee's data is retained in full, even
  though it's no longer reachable through the directory — nothing is deleted.
- **Uniqueness is server-enforced**: email and employee number uniqueness is validated by the
  system at the point of creation or update; this spec does not require the system to pre-empt a
  conflict before submission.
- **Scope boundary**: this feature covers only the Employees module. Other pending modules
  (Customers, Orders, Vehicles) remain out of scope and keep their current "coming soon"
  placeholder state in navigation.
