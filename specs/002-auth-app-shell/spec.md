# Feature Specification: Authenticated App Shell

**Feature Branch**: `002-auth-app-shell`

**Created**: 2026-08-18

**Status**: Draft

**Input**: User description: "Implementar autenticación y un shell de aplicación autenticado para
ShipmentTracker frontend, más un refactor de la pantalla de envíos existente." (full description
covers: login, personalized home screen, role-scoped sidebar with user identity and logout,
sidebar references to not-yet-built modules, and a Shipment list refactor to match real
role-gated capabilities.)

## Clarifications

### Session 2026-08-18

- Q: Para el rol `Driver` (que hoy no puede consultar la lista de envíos en el backend), ¿qué debe mostrar el sidebar? → A: Driver no ve ningún módulo funcional en el sidebar (solo su identidad + logout).
- Q: Cuando la sesión expira mientras el usuario ya está usando la app, ¿debe verse un mensaje explicando que la sesión expiró antes de mandarlo al login, o basta con una redirección silenciosa? → A: Redirección con mensaje breve visible en el login ("Tu sesión expiró, inicia sesión de nuevo").

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Log in and reach the app only with a valid session (Priority: P1)

A staff member opens the application, enters their email and password, and is let into the app
only if those credentials are valid and their account is not locked. Anyone who tries to reach
any other screen without having logged in is sent back to the login screen instead.

**Why this priority**: This is the gate for everything else — without it, there is no
authenticated experience to build a home screen, sidebar, or shipment view on top of, and without
enforcing it on every screen, "login" would be cosmetic rather than a real access control.

**Independent Test**: Attempt to open any in-app screen directly without logging in and confirm
you land on the login screen; then log in with valid credentials and confirm you reach the app;
then attempt login with an invalid password and confirm you're rejected with a generic message.

**Acceptance Scenarios**:

1. **Given** no active session, **When** a user navigates directly to any screen other than login,
   **Then** they are redirected to the login screen.
2. **Given** the login screen, **When** a user submits a valid email and password, **Then** they
   are granted a session and taken into the application.
3. **Given** the login screen, **When** a user submits an incorrect email or password, **Then**
   they see a single generic error message that does not indicate which field was wrong.
4. **Given** the login screen, **When** a user submits credentials for a locked account, **Then**
   they see a clear message that the account is locked, without other account details.

---

### User Story 2 - See a personalized home screen after login (Priority: P2)

Right after logging in, the user lands on a home screen that greets them by name, so they get
immediate confirmation that they're logged in as themselves.

**Why this priority**: Confirms login succeeded and personalizes the experience, but the app is
still usable (via direct navigation to Shipments) without this specific screen existing.

**Independent Test**: Log in and confirm the landing screen shows a greeting using the logged-in
user's name.

**Acceptance Scenarios**:

1. **Given** a successful login for a user with a full name on file, **When** the home screen
   loads, **Then** it greets them using that full name.
2. **Given** a successful login for a user with no full name on file, **When** the home screen
   loads, **Then** it greets them using their email instead.

---

### User Story 3 - See a role-scoped sidebar with my own identity (Priority: P2)

Once inside the app, the user sees a persistent sidebar listing the modules they're allowed to
use, plus their own name and role, so they always know who they're logged in as and what they can
access.

**Why this priority**: Navigation and self-identification are core to using the app beyond a
single screen, but the app is still minimally usable without it (e.g., staying on one screen).

**Independent Test**: Log in as users with different roles and confirm each sees only the modules
appropriate to their role, plus their own name/role displayed in the sidebar.

**Acceptance Scenarios**:

1. **Given** an authenticated session, **When** any authenticated screen is shown, **Then** the
   sidebar is visible and shows the current user's name and role.
2. **Given** an authenticated session for a given role, **When** the sidebar renders, **Then** it
   shows only the modules that role is allowed to access, per the role-to-module mapping in
   Assumptions.
3. **Given** a module that exists in the backend but has no screen built yet, **When** it appears
   in the sidebar for an allowed role, **Then** it is visually present but not a working link
   (e.g., disabled or labeled as upcoming).

---

### User Story 4 - Log out and have the session actually end (Priority: P2)

The user can click a clearly identifiable logout control in the sidebar, and after doing so, the
session is genuinely over — not just hidden client-side.

**Why this priority**: Without a real logout, a shared or compromised device keeps a live session
active, which is a meaningful gap in an otherwise-complete authenticated shell.

**Independent Test**: Log in, click logout, confirm you're returned to the login screen, and
confirm that trying to reuse the prior session (e.g., navigating back or reusing the same
browser tab state) no longer grants access.

**Acceptance Scenarios**:

1. **Given** an authenticated session, **When** the user activates the logout control, **Then**
   they are returned to the login screen.
2. **Given** a session that was just logged out, **When** any further attempt is made to access an
   authenticated screen using that same prior session, **Then** access is denied and the user is
   redirected to login.

---

### User Story 5 - Shipment actions match what my role can actually do (Priority: P3)

A user viewing the shipment list only sees the "create" and "edit" actions if their role is
actually permitted to perform them, instead of the current behavior where every logged-in user
sees the same controls regardless of what the system will actually let them do.

**Why this priority**: This is a correctness/trust fix on top of an already-functional screen
(pagination and search from the prior feature keep working); it doesn't block the rest of the
shell from being usable.

**Independent Test**: Log in as a role permitted to create/edit shipments and confirm those
controls appear; log in as a role that is only permitted to view shipments and confirm those
controls are absent (list remains otherwise fully usable — browsing, filtering, searching).

**Acceptance Scenarios**:

1. **Given** a logged-in user whose role may create and update shipments, **When** they view the
   shipment list, **Then** the "new shipment" and "edit" controls are visible and usable.
2. **Given** a logged-in user whose role may only view shipments, **When** they view the shipment
   list, **Then** the "new shipment" and "edit" controls are not shown, while browsing, filtering,
   and searching remain fully available.

### Edge Cases

- What happens when a session expires while the user is actively using the app (not just at
  login)? The next action that requires the session MUST redirect the user to login, showing a
  brief message explaining the session expired, rather than a silent redirect or a broken/
  partially-loaded screen (see Clarifications and FR-015).
- What happens when a user's role does not match any module beyond Shipments (or, per
  Clarifications, matches no functional module at all — e.g. `Driver`)? The sidebar MUST still
  render correctly, showing only what that role is entitled to (at minimum, their own identity and
  logout, with zero functional module links for a role like `Driver`).
- What happens when the login endpoint reports the account as locked versus simply reporting
  invalid credentials? Both MUST be shown as clear, distinct-enough messages without leaking which
  specific credential was wrong (per Acceptance Scenarios 3–4 of User Story 1).
- What happens if the underlying session/cookie mechanism itself is not yet fully wired between
  frontend and backend (see Assumptions)? This is treated as an external dependency risk to flag,
  not a scenario this feature's frontend logic alone can resolve.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a login screen that accepts an email and password.
- **FR-002**: System MUST reject invalid credentials and locked accounts with clear, generic
  feedback that does not reveal which specific input (email vs. password) was incorrect.
- **FR-003**: System MUST establish an authenticated session on successful login and use it to
  gate access to every other screen.
- **FR-004**: System MUST redirect any unauthenticated attempt to reach a non-login screen back to
  the login screen.
- **FR-005**: System MUST show a home screen immediately after login that greets the user by full
  name, or by email when no full name is available.
- **FR-006**: System MUST show a persistent sidebar on every authenticated screen.
- **FR-007**: The sidebar MUST display the current user's own name (or email fallback) and role.
- **FR-008**: The sidebar MUST show only the modules the current user's role is entitled to see,
  per the role-to-module mapping in Assumptions.
- **FR-009**: The sidebar MUST include modules that exist in the backend but have no screen built
  yet (Branches, Customers, Employees, Orders, Vehicles), shown as visually present but
  non-functional references for future work — never as working navigation links.
- **FR-010**: The sidebar MUST include an icon-based control dedicated to logging out.
- **FR-011**: Logging out MUST end the session such that it cannot grant access again afterward,
  not merely clear local UI state.
- **FR-012**: After logout, the system MUST return the user to the login screen and enforce FR-004
  for any further access attempt.
- **FR-013**: The shipment list's create and edit controls MUST only be shown to a user whose role
  is permitted to perform those specific actions; a user without that permission MUST still be
  able to browse, filter, and search shipments.
- **FR-014**: Shipment data shown anywhere in the app MUST be limited to what the system actually
  provides for a shipment today (tracking number, recipient, status, creation date, delivery
  date) — no additional fields may be presented as if they were available.
- **FR-015**: When a session expires mid-use (not at initial login), the system MUST redirect the
  user to the login screen with a brief, visible message explaining that their session expired,
  distinct from the invalid-credentials/locked-account messages defined in FR-002.

### Key Entities

- **User Session**: The identity behind the current authenticated visit — display name (or email
  fallback), role, and (when applicable) branch. Drives what the sidebar shows and what shipment
  actions are available.
- **Module**: A distinct navigable area of the application. Today, only "Shipments" is functional;
  "Branches," "Customers," "Employees," "Orders," and "Vehicles" exist only as sidebar references
  for future work in this feature's scope.
- **Shipment**: Unchanged from the prior feature (tracking number, recipient, status, created
  date, optional delivered date) — this feature does not add new shipment fields, only changes
  which actions are shown based on the viewer's role.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A staff member with valid credentials can go from the login screen to seeing their
  personalized home screen in a single attempt, with no more than one page transition.
- **SC-002**: 100% of attempts to reach an authenticated screen without a valid session result in
  a redirect to login (verified across at least three different in-app screens/paths tried
  directly).
- **SC-003**: 100% of post-logout attempts to reuse the prior session are denied and redirected to
  login.
- **SC-004**: Across all defined roles, sidebar module visibility matches the role-to-module
  mapping with zero mismatches (no role ever sees a functional link to a module it isn't entitled
  to, and no entitled role is missing a module it should see).
- **SC-005**: Across all defined roles, shipment create/edit controls appear only for roles
  permitted to use them, with zero instances of an unauthorized role seeing those controls.

## Assumptions

- **Role-to-module visibility mapping** (confirmed 2026-08-18, see Clarifications): `SuperAdmin`
  sees every module listed in the sidebar (including the not-yet-built ones, per FR-009);
  `BranchManager`, `Operator`, and `WarehouseStaff` see only the "Shipments" module for now, since
  it's the only module with a real screen and the only one their role is authorized to view today;
  `Driver` sees no functional module at all (only their own identity and the logout control),
  since `Driver` is not authorized to view the shipment list in the backend today — showing
  "Shipments" to `Driver` would present a link that fails on click.
- **Session persistence**: no "remember me" / extended persistence is required — a session lasting
  as long as the browser tab/cookie remains valid is sufficient.
- **No self-service account management**: password reset, user registration, and role/permission
  management from the frontend are explicitly out of scope for this feature.
- **External dependency risk**: this feature assumes the backend's session-cookie mechanism can
  actually be used cross-origin from this frontend. If that turns out not to be reliably wired
  today, closing that gap is backend work and an external blocker to this feature's end-to-end
  completion — not something resolved by frontend logic alone.
- **No new shipment data**: the shipment list refactor in this feature changes *which actions are
  shown*, not *what data is shown* — no shipment fields beyond what's already displayed today are
  assumed to be available.
- **Scope boundary on new modules**: Branches, Customers, Employees, Orders, and Vehicles are
  referenced in the sidebar only as a map of what exists in the backend for future features; no
  functionality, data fetching, or screens for those modules are built in this feature.
