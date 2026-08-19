---

description: "Task list for Customer Management Module"
---

# Tasks: Customer Management Module

**Input**: Design documents from `/specs/006-customers-module/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/customers-endpoint.md, quickstart.md

**Tests**: No automated test suite exists in this repository (plan.md Technical Context).
Verification is manual, via `quickstart.md` scenarios — each user story phase ends with a
verification task referencing its scenario(s) instead of automated test tasks.

**Organization**: Tasks are grouped by user story (spec.md priorities P1–P5). This feature starts
with **zero** frontend footprint (no partial `types/customer.ts` or `customerService.ts`) and
requires **no backend changes** — unlike Vehicles, `GET /api/customers` already supports
`onlyActive` from day one (research.md Decision 1). Each write capability
(`createIndividualCustomer`, `createBusinessCustomer`, `updateCustomer`, `deactivateCustomer`,
`getCustomerById`) is added to `customerService.ts` inside the story that first needs it. Create/
edit/detail are modals from the start (no routed pages).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/no shared dependency)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

## Path Conventions

Single-project frontend: `src/app/`, `src/components/`, `src/features/`, `src/services/`,
`src/types/` at repository root. No `tests/` directory exists. No backend files touched by this
feature.

---

## Phase 1: Setup

**Purpose**: Confirm no new dependency is needed, and confirm the two facts this whole feature's
role-gating rests on, before writing any code

- [X] T001 Confirm research.md Decision 6 still holds: no new shadcn/ui component or other
      dependency is required (list/detail/form are plain composed Tailwind markup, same approach
      as the equivalent components in Branches/Employees/Vehicles). No source files changed by
      this task — if something has changed since planning, stop and re-run `/speckit-plan` rather
      than silently adding a dependency. **Result**: confirmed — `Select`, `Pagination`,
      `ConfirmDialog`, `RequiredMark`, `Button`, `DropdownMenu` all already installed. No changes.
- [X] T002 Re-verify research.md Decision 1 directly against
      `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Web\Controllers\CustomerController.cs`:
      confirm the per-action `[Authorize]` attributes are unchanged — `BranchManager` on both
      create actions, `PUT`, and `DELETE`; `BranchManager,Operator` on `GET` (list) and
      `GET {id}` — and confirm `GetCustomers` still accepts an `onlyActive` query parameter (no
      backend gap to fix, unlike Vehicles). No source files changed by this task — if either fact
      has changed, stop and flag it before continuing. **Result**: confirmed unchanged — per-action
      `[Authorize(Roles = Roles.BranchManager)]` on both create actions/PUT/DELETE,
      `[Authorize(Roles = Roles.BranchManager + "," + Roles.Operator)]` on GET list/detail;
      `GetCustomers` already has `[FromQuery] bool onlyActive = true`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: New types (including the type-aware `toUpdateCustomerDto` and CURP/RFC format
validators), the read-only service call, role helpers, and the sidebar/route scaffold that every
user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 [P] Create `src/types/customer.ts`: `CustomerType`, `CUSTOMER_TYPE_LABEL`/
      `CUSTOMER_TYPE_OPTIONS` (Spanish labels, same pattern as `VEHICLE_TYPE_LABEL`),
      `IndividualDetailDto`, `BusinessDetailDto`, `CustomerDetailDto` (with `individual`/
      `business` nested per the discriminated union), `CreateIndividualCustomerDto`,
      `CreateBusinessCustomerDto`, `UpdateCustomerDto` (all type-specific fields optional), and
      `validateGovernmentId(value)`/`validateTaxId(value)` implementing the CURP/RFC regexes
      (research.md Decision 5) — all per data-model.md. This file is entirely new. **Result**:
      done as described.
- [X] T004 [P] Add `toUpdateCustomerDto(customer: CustomerDetailDto): UpdateCustomerDto` to
      `src/types/customer.ts` (data-model.md) — the type-aware mapping that populates only the
      fields matching the customer's real type and nulls out the other type's fields. Can run
      alongside T003 (same file, no conflicting regions — combine into one edit pass if easier).
      **Result**: T003 and T004 done together in one edit pass, as anticipated; used `?? ""`/`??
      null` fallbacks for the `business`/`individual` nested object in case it's unexpectedly
      absent, so `tsc` doesn't need a non-null assertion.
- [X] T005 Implement `getCustomers(onlyActive, type?, page, pageSize)` in new
      `src/services/customerService.ts`, exporting `DEFAULT_PAGE_SIZE = 5` (research.md
      Decision 8) — `credentials: 'include'`, `throwIfNotOk` from `apiClient.ts`, reusing the
      generic `PagedResult<T>` from `types/shipment.ts` (same reuse the other three services
      already established). Depends on T003 for types. **Result**: done as described.
- [X] T006 Add `canViewCustomers(role)` and `canManageCustomers(role)` to `src/types/auth.ts`
      (research.md Decision 2 — dedicated helpers, not reused `canViewBranches`/
      `canManageBranches`, despite the identical role sets today): `canViewCustomers` —
      `BranchManager`/`Operator`/`SuperAdmin`; `canManageCustomers` — `BranchManager`/
      `SuperAdmin`. Activate the `"customers"` entry in `SIDEBAR_MODULES` with
      `href: "/customers"` (was `null`), and add `"customers"` to **both**
      `SIDEBAR_MODULES_BY_ROLE.BranchManager` and `SIDEBAR_MODULES_BY_ROLE.Operator` (currently
      neither has it) — `SuperAdmin` already includes it. Add a `/customers` route in
      `src/app/AppRouter.tsx` pointing to a temporary placeholder element, to be replaced by the
      real page in US1. Depends on T002 (role confirmation). **Result**: done as described;
      `tsc -b` and ESLint clean on all Foundational files.

**Checkpoint**: Types, the list call, role gating, and navigation scaffolding all exist — user
story work can now begin.

---

## Phase 3: User Story 1 - Browse the customer directory (Priority: P1) 🎯 MVP

**Goal**: A paginated customer list with type and active/inactive filters, reachable from the
sidebar (spec FR-001–FR-003).

**Independent Test**: `quickstart.md` Scenario 1.

### Implementation for User Story 1

- [X] T007 [US1] Build `src/features/customers/CustomerList.tsx`: title/subtitle block (same
      layout as the other modules' un-centered header), a type filter (`Select` with
      `CUSTOMER_TYPE_OPTIONS`) and an active/inactive filter (both using the project's own
      `Select`, same `ACTIVE_FILTER_OPTIONS` pattern as `BranchList`/`VehicleList`), a table of
      customers — the "name" column resolved per row: `individual.firstName + " " +
      individual.lastName` when `type === "Individual"`, `business.businessName` otherwise — and
      `Pagination`. Calls `getCustomers` (T005) on filter/page change. No row actions yet (added
      by later stories). Depends on T003, T005. **Result**: done as described; the display-name
      helper defensively falls back to `""` for a missing nested `individual`/`business` object
      rather than throwing, matching the optional-chaining style already used elsewhere.
- [X] T008 [US1] Replace the `/customers` placeholder in `src/app/AppRouter.tsx` with the real
      `CustomerList` (T007), inside the authenticated layout subtree (same pattern as
      `/branches`/`/employees`/`/vehicles`). Depends on T006, T007. **Result**: done — `tsc -b`
      and `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `CustomerList.tsx`'s filter effect.
- [ ] T009 [US1] Manually verify `quickstart.md` Scenario 1 ("Browse the directory with type and
      active/inactive filtering"). **Not run by the implementer session unless a live backend +
      seeded customers + browser are available** — if so, note the result here; otherwise leave
      for the user per the established pattern from prior features.

**Checkpoint**: User Story 1 independently verified — a working, filterable customer directory is
the shippable MVP slice.

---

## Phase 4: User Story 2 - View a customer's full details (Priority: P2)

**Goal**: A read-only detail view showing all of a customer's shared data plus the fields specific
to their type (spec FR-004).

**Independent Test**: `quickstart.md` Scenario 2.

### Implementation for User Story 2

- [X] T010 [P] [US2] Implement `getCustomerById(id)` in `src/services/customerService.ts`.
      Depends on T003 for types; independent of T007–T009 (different file). **Result**: done —
      not currently called from `CustomerDetailModal` (T012 reuses the row's already-fetched
      `CustomerDetailDto`), kept for API-surface parity with the other three modules'
      `getXById`.
- [X] T011 [P] [US2] Build `src/features/customers/CustomerDetailModal.tsx`: read-only view of the
      shared fields (email, phone, full address) plus a conditional section — Individual fields
      (first name, last name, birth date or its absence, government id) when
      `type === "Individual"`, Business fields (business name, tax id, legal representative,
      industry or its absence, credit limit or its absence) when `type === "Business"` — modeled
      on the equivalent detail modals in the other three modules. No role gating beyond having
      reached the module. **Result**: done as described; the title/subtitle line resolves the
      display name inline the same way `CustomerList`'s column does.
- [X] T012 [US2] Add a "Ver detalles" action per row in `CustomerList.tsx` (T007) that opens
      `CustomerDetailModal` (T011) using data already in the row (no extra fetch needed, since
      `getCustomers` returns full `CustomerDetailDto`s including the nested type detail). Depends
      on T007, T011. **Result**: done via a `DropdownMenu`/`MoreVertical` row action, same pattern
      as the other three modules. `tsc -b` and `vite build` clean; only the same pre-existing
      accepted `react-hooks/set-state-in-effect` finding as T008.
- [ ] T013 [US2] Manually verify `quickstart.md` Scenario 2 ("View customer details, both
      types").

**Checkpoint**: User Stories 1 and 2 both independently verified.

---

## Phase 5: User Story 3 - Register a new customer, Individual or Business (Priority: P3)

**Goal**: A user with write access can register a customer of either type in one action (spec
FR-005–FR-009).

**Independent Test**: `quickstart.md` Scenario 3.

### Implementation for User Story 3

- [X] T014 [P] [US3] Implement `createIndividualCustomer(dto: CreateIndividualCustomerDto)` and
      `createBusinessCustomer(dto: CreateBusinessCustomerDto)` as two separate functions in
      `src/services/customerService.ts` (research.md Decision 3 — never unified into one). Depends
      on T003; independent of other US3 tasks. **Result**: done as described.
- [X] T015 [US3] Build `src/features/customers/CustomerForm.tsx` (research.md Decision 4): shared
      base fields (email, phone, address, city, state, zip code, country) with `RequiredMark`;
      accepts a `mode: "create" | "edit"` prop. In create mode, renders a type selector
      (Individual/Business via `Select`) that toggles which type-specific field group is shown and
      required, clearing the other group's values on switch; in edit mode, the type is rendered as
      a fixed label (not editable) sourced from the customer being edited, and only that type's
      field group is shown. Individual fields: first name, last name (required), birth date
      (optional), government id (required, validated client-side with `validateGovernmentId` from
      T003 before submit). Business fields: business name, legal representative (required), tax id
      (required, validated client-side with `validateTaxId`), industry (optional), credit limit
      (optional, must be `>= 0` if provided). `onSubmit` receives the assembled DTO shaped for the
      relevant create/update call — uniqueness (email/government id/tax id) is never pre-empted
      client-side (spec Assumptions), surfacing via the existing `ApiError` pattern instead.
      Depends on T003. **Result**: done as described; `onSubmit` emits a `CustomerFormOutput`
      discriminated union (`{ type: "Individual", base, individual }` |
      `{ type: "Business", base, business }`) so callers assemble the exact DTO shape each
      endpoint needs without re-deriving the type.
- [X] T016 [US3] Build `src/features/customers/CustomerCreateModal.tsx`: wraps `CustomerForm`
      (T015) in create mode, and on submit calls `createIndividualCustomer` or
      `createBusinessCustomer` (T014) depending on the type chosen in the form, closes and signals
      the list to refresh on success, surfaces server errors (including uniqueness conflicts,
      FR-008/FR-009) via the existing `ApiError` pattern. Modeled on `EmployeeCreateModal.tsx`/
      `VehicleCreateModal.tsx` — no routed page is built first. Depends on T014, T015. **Result**:
      done as described; unlike `VehicleCreateModal`, no branch-fetching `useEffect` — Customers
      has no branch relationship.
- [X] T017 [US3] Add a "Nuevo cliente" button in `CustomerList.tsx` (T007) that opens
      `CustomerCreateModal` (T016), gated by `canManageCustomers(session.role)` (T006) — unlike
      Employees/Vehicles (where the whole module is already write-restricted), Customers has
      genuine read/write role separation, so this button MUST be hidden entirely for read-only
      users (`Operator`), matching `BranchList`'s "Nueva sucursal" gating pattern, not
      `EmployeeList`'s ungated button. Depends on T007, T016. **Result**: done as described; button
      uses the `CirclePlus` icon (matching the recently updated Branches/Vehicles "Nuevo X" icon
      convention) and reloads the current filtered/paged list on success. `tsc -b` and
      `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `CustomerList.tsx`'s filter effect.
- [ ] T018 [US3] Manually verify `quickstart.md` Scenario 3 ("Register both customer types"),
      including the malformed CURP/RFC cases, the duplicate email case, the independent
      government-id-vs-tax-id uniqueness-scope case, and that `Operator` can browse but not
      create (FR-014).

**Checkpoint**: User Stories 1–3 independently verified.

---

## Phase 6: User Story 4 - Edit an existing customer, type fixed (Priority: P4)

**Goal**: A user with write access can update a customer's shared and type-specific data without
ever changing their type (spec FR-010).

**Independent Test**: `quickstart.md` Scenario 4.

### Implementation for User Story 4

- [X] T019 [P] [US4] Implement `updateCustomer(id, dto: UpdateCustomerDto)` in
      `src/services/customerService.ts`. Depends on T003; independent of other US4 tasks.
      **Result**: done as described.
- [X] T020 [US4] Build `src/features/customers/CustomerEditModal.tsx`: reuses the row's
      already-fetched `CustomerDetailDto` (no extra fetch — not `getCustomerById`), renders
      `CustomerForm` (T015) in edit mode pre-filled with that data (keyed by `customer.id` so
      `CustomerForm`'s internal state resets correctly when a different row is opened), calls
      `updateCustomer` (T019) on submit using `toUpdateCustomerDto` (T004) as the base, overlaying
      the form's edited field values before sending, closes and signals the list to refresh on
      success. Depends on T004, T015, T019. **Result**: done — assembles `UpdateCustomerDto`
      directly from the form's `CustomerFormOutput` (same shape `toUpdateCustomerDto` produces),
      keeping `customer.isActive` unchanged since editing never toggles active state.
- [X] T021 [US4] Add an "Editar" action per row in `CustomerList.tsx` (T007) that opens
      `CustomerEditModal` (T020) with that row's `CustomerDetailDto`, gated by
      `canManageCustomers` (T006) — same gating rationale as T017. Depends on T007, T020.
      **Result**: done as described; `tsc -b` and `vite build` clean, only the same pre-existing
      accepted `react-hooks/set-state-in-effect` finding.
- [ ] T022 [US4] Manually verify `quickstart.md` Scenario 4 ("Edit a customer, type is fixed"),
      including the duplicate email/government-id/tax-id conflict cases on edit.

**Checkpoint**: User Stories 1–4 independently verified; `toUpdateCustomerDto` (T004) is ready for
US5 to reuse.

---

## Phase 7: User Story 5 - Deactivate and reactivate a customer (Priority: P5)

**Goal**: A user with write access can deactivate an active customer and reactivate an inactive
one without re-entering unchanged data (spec FR-011–FR-013).

**Independent Test**: `quickstart.md` Scenario 5, plus Scenario 6 (read-only enforcement across
the whole module for `Operator`).

### Implementation for User Story 5

- [X] T023 [P] [US5] Implement `deactivateCustomer(id)` in `src/services/customerService.ts`.
      Depends on T003; independent of other US5 tasks. **Result**: done as described (`DELETE`,
      no response body).
- [X] T024 [US5] Add "Desactivar"/"Reactivar" row actions in `CustomerList.tsx` (T007), gated by
      `canManageCustomers` (T006), reusing the existing `src/components/ConfirmDialog.tsx` via the
      same `toggleTarget` state pattern as `BranchList.tsx`/`VehicleList.tsx`: "Desactivar"
      confirms then calls `deactivateCustomer` (T023); "Reactivar" confirms then calls
      `updateCustomer` with the row's own `CustomerDetailDto` mapped through `toUpdateCustomerDto`
      (T004) and `isActive: true` — no extra fetch. Both **reload the list from the server**
      (respecting the current type/active filters) after either action, since `onlyActive` has
      been supported from day one (research.md Decision 7 — same plain pattern as Vehicles, no
      Employees-style local-state workaround needed). Depends on T019 (US4, for
      `toUpdateCustomerDto`'s first real use in an update call), T023. **Result**: done as
      described, wired together with T021 in the same edit pass since both extend `CustomerList`'s
      `DropdownMenu` and reuse the same `toggleTarget` scaffolding as `BranchList.tsx`. `tsc -b` and
      `vite build` clean; only the same pre-existing accepted `react-hooks/set-state-in-effect`
      finding.
- [ ] T025 [US5] Manually verify `quickstart.md` Scenario 5 ("Deactivate and reactivate a
      customer") and Scenario 6 ("Read-only enforcement for Operator" — confirm `Operator` can
      browse and view details but cannot reach any write action anywhere in the module).

**Checkpoint**: All five user stories independently verified.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final quality gate

- [X] T026 Run the full quality gate: `npx tsc -b`, `npx eslint src/features/customers
      src/services/customerService.ts src/types/customer.ts src/types/auth.ts
      src/app/AppRouter.tsx`, and `npx vite build` from the repository root; confirm no new errors
      beyond any pre-existing, unrelated ones (constitution Principle III — do not fix those
      incidentally here). No backend quality gate needed — this feature makes no backend changes.
      **Result**: all three clean; ESLint's only finding is the same pre-existing accepted
      `react-hooks/set-state-in-effect` on `CustomerList.tsx`'s filter effect (identical pattern on
      every other module). `dist/` removed after each build per convention.
- [X] T027 [P] Sweep for leftover scaffolding: confirm the Foundational placeholder element from
      T006 no longer exists anywhere, and that no unused imports were left behind across the
      files touched in this feature. **Result**: confirmed — `AppRouter.tsx`'s `/customers` route
      points at the real `CustomerList` component (no placeholder element remains); `tsc -b`/ESLint
      report no unused-import diagnostics across any touched file.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: T005 depends on T003; T006 depends on T002 — BLOCKS all user
  stories.
- **User Stories (Phase 3–7)**: All depend on Foundational (Phase 2) completion.
  - US1 (T007–T009) — the MVP slice, no dependency on US2–US5.
  - US2 (T010–T013) depends on US1's `CustomerList.tsx` (T007) to attach its "Ver detalles"
    action, but its service/modal work (T010/T011) is independent and can start immediately after
    Foundational.
  - US3 (T014–T018) depends on US1's `CustomerList.tsx` (T007) for the "Nuevo cliente" entry
    point, but its service/form/modal work (T014/T015) is independent and can start immediately
    after Foundational.
  - US4 (T019–T022) similarly depends on `CustomerList.tsx` (T007) for its "Editar" entry point
    and reuses US3's `CustomerForm` (T015) — cannot start its `CustomerForm` usage before US3's
    T015 lands, though `updateCustomer` (T019) itself is independent.
  - **US5 depends on US4**: T024 reuses `toUpdateCustomerDto` (T004, Foundational) the same way
    T020 (US4) first put it to real use in an update call — mirrors how US5 depended on US4 in
    every prior module, to avoid duplicating that mapping logic.
- **Polish (Phase 8)**: Depends on all five user stories being verified.

### Parallel Opportunities

- T003/T004 (types, same file) can be combined into one edit pass or done sequentially — not
  meaningfully parallelizable since they touch the same file.
- T010/T011 (US2), T014 (US3), T019 (US4), T023 (US5) can all run in parallel with each other and
  with US1's T007 once Foundational is done — each touches a different file with no
  cross-dependency until their respective "wire into `CustomerList`/`CustomerForm`" tasks.

---

## Parallel Example: Right after Foundational

```bash
Task: "Build CustomerList.tsx (US1)"
Task: "Implement getCustomerById in customerService.ts (US2)"
Task: "Build CustomerDetailModal.tsx (US2)"
Task: "Implement createIndividualCustomer/createBusinessCustomer in customerService.ts (US3)"
Task: "Implement updateCustomer in customerService.ts (US4)"
Task: "Implement deactivateCustomer in customerService.ts (US5)"
```

All of the above touch different files and have no dependency on one another — only the "wire
into CustomerList" / "wire into CustomerForm" tasks that follow need to happen in story-priority
order. `ConfirmDialog` is not listed since it already exists from the Branches feature.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1: browse the directory).
3. **STOP and VALIDATE**: a filterable (type + active/inactive), paginated customer directory
   reachable from the sidebar (for `BranchManager`/`Operator`/`SuperAdmin`) is a fully working,
   demonstrable slice on its own.

### Incremental Delivery

1. Setup + Foundational → types (incl. type-aware mapping and format validators), list call, role
   gating, navigation scaffold ready.
2. US1 (T007–T009) → MVP: directory works, with type + active/inactive filtering from day one.
   Demo-able.
3. US2 (T010–T013) → detail view added, rendering the right type-specific section.
4. US3 (T014–T018) → registration added for both types; `CustomerForm` now exists for US4 to
   reuse.
5. US4 (T019–T022) → editing added, type fixed, including `toUpdateCustomerDto`'s first real use.
6. US5 (T023–T025) → deactivate/reactivate added, reusing US4's mapping helper, with a plain
   server-reload pattern (no workaround needed).
7. Polish (T026–T027) → final quality gate, scaffolding cleanup.

## Notes

- This is the second module (after Vehicles) where the frontend starts completely empty — no
  partial `types/customer.ts` or `customerService.ts` to extend.
- `customerService.ts` grows by story (T005 → T010 → T014 → T019 → T023), consistent with how the
  other three services grew, and with constitution Principle III (small, reversible changes).
- `CustomerForm.tsx` is built once in US3 and reused unmodified (mode-aware) by US4 — same "no
  duplicated validation logic between create and edit" outcome as the other modules' forms, with
  the added type-conditional rendering documented in research.md Decision 4.
- Unlike Employees/Vehicles, this module has genuine read/write role separation
  (`canViewCustomers` vs. `canManageCustomers`), so every write-triggering UI element (T017, T021,
  T024's row actions) is gated — this module's `CustomerList` is closer to `BranchList` in that
  respect than to `EmployeeList`/`VehicleList`, where the whole module was already
  write-restricted and no additional per-button gating was needed.
- No backend task exists in this feature — `GET /api/customers` already supports `onlyActive`, so
  T024's deactivate/reactivate reload works correctly from the first implementation, with no
  Employees-style temporary local-state patch and no later backend-fix task like Vehicles' T003.
- Commit per task or small logical group, keeping each user story's slice as its own
  independently revertible commit, per constitution Principle III.
