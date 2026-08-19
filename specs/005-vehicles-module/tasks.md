---

description: "Task list for Vehicle Fleet Management Module"
---

# Tasks: Vehicle Fleet Management Module

**Input**: Design documents from `/specs/005-vehicles-module/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/vehicles-endpoint.md, quickstart.md

**Tests**: No automated test suite exists in this repository (plan.md Technical Context).
Verification is manual, via `quickstart.md` scenarios — each user story phase ends with a
verification task referencing its scenario(s) instead of automated test tasks.

**Organization**: Tasks are grouped by user story (spec.md priorities P1–P5). Unlike Branches and
Employees, this feature starts with **zero** frontend footprint (no partial `types/vehicle.ts` or
`vehicleService.ts`), and includes one small, scoped **backend** task in Foundational — adding the
`onlyActive` parameter to `GET /api/vehicles`, since research.md Decision 1 confirmed the backend
doesn't support it yet and the spec requires a working filter in the MVP slice itself. Each write
capability (`createVehicle`, `updateVehicle`, `deactivateVehicle`, `getVehicleById`) is added to
`vehicleService.ts` inside the story that first needs it, mirroring how the other three services
grew incrementally. Create/edit/detail are modals from the start (no routed pages to convert
later).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/no shared dependency)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

## Path Conventions

Frontend (this repo): `src/app/`, `src/components/`, `src/features/`, `src/services/`,
`src/types/` at repository root. No `tests/` directory exists.

Backend (`C:\Users\Angel\Documents\ShipmentTracker`): `ShipmentTracker.Core/`,
`ShipmentTracker.Services/`, `ShipmentTracker.Web/` — only touched by T003.

---

## Phase 1: Setup

**Purpose**: Confirm no new dependency is needed, and confirm the two facts this whole feature's
role-gating and backend work rest on, before writing any code

- [X] T001 Confirm research.md Decision 4 still holds: no new shadcn/ui component or other
      dependency is required (list/detail/form are plain composed Tailwind markup, same approach
      as `BranchList`/`EmployeeList` and their detail/form components). No source files changed by
      this task — if something has changed since planning, stop and re-run `/speckit-plan` rather
      than silently adding a dependency. **Result**: confirmed — `Select`, `Pagination`,
      `ConfirmDialog`, `RequiredMark`, `Button`, `DropdownMenu` all already installed. No changes.
- [X] T002 Re-verify research.md Decisions 1 and 2 directly against
      `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Services\VehicleService.cs` and
      `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Web\Controllers\VehicleController.cs`:
      confirm `GetVehiclesAsync` still unconditionally filters `x.IsActive` (no `onlyActive`
      parameter yet) and that the controller's class-level `[Authorize(Roles = Roles.BranchManager)]`
      is unchanged with `Operator` still absent. No source files changed by this task — if either
      fact has changed, stop and flag it before continuing (it decides whether T003 and T006 are
      still needed as written). **Result**: confirmed unchanged — `GetVehiclesAsync` still filters
      `x.IsActive` hardcoded to true; single class-level `[Authorize(Roles = Roles.BranchManager)]`,
      `Operator` not mentioned anywhere in the controller.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The backend `onlyActive` fix, new frontend types, the read-only service call, and the
sidebar/route scaffold that every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 **(Backend)** Add `onlyActive` support to `GET /api/vehicles`, exactly mirroring the fix
      already applied to Employees (research.md Decision 1):
      1. `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Core\Interfaces\Services\IVehicleService.cs`
         — add `bool onlyActive = true` as the first parameter of `GetVehiclesAsync`.
      2. `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Services\VehicleService.cs` —
         change the filter expression from `x.IsActive` to `x.IsActive == onlyActive` (both the
         branch-filtered and unfiltered branches of the conditional).
      3. `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Web\Controllers\VehicleController.cs`
         — add `[FromQuery] bool onlyActive = true` to `GetVehicles`, passed through as the first
         argument to the service call.
      Run `dotnet build` from the backend repo root to confirm no new errors. No DTO/schema change.
      Depends on T002. **Result**: done exactly as described; full solution `dotnet build`
      succeeds with 0 errors (only pre-existing, unrelated nullability warnings).
- [X] T004 [P] Create `src/types/vehicle.ts`: `VehicleType`, `VEHICLE_TYPE_LABEL` (Spanish labels,
      same pattern as `EMPLOYEE_ROLE_LABEL`), `VEHICLE_TYPE_OPTIONS`, `VehicleDto`,
      `CreateVehicleDto`, `UpdateVehicleDto`, and `toUpdateVehicleDto(vehicle): UpdateVehicleDto`
      (all per data-model.md) — mirrors `types/employee.ts`'s structure exactly, but this file is
      entirely new (no existing partial content to extend). **Result**: done as described.
- [X] T005 Create `src/services/vehicleService.ts` with `getVehicles(onlyActive, branchId?, page,
      pageSize)`, exporting `DEFAULT_PAGE_SIZE = 5` (research.md Decision 7) — `credentials:
      'include'`, `throwIfNotOk` from `apiClient.ts`, reusing the generic `PagedResult<T>` from
      `types/shipment.ts` (same reuse `branchService.ts`/`employeeService.ts` already
      established). Depends on T003 (the query param must exist server-side) and T004 (for
      types). **Result**: done as described.
- [X] T006 Add `canViewVehicles(role)` to `src/types/auth.ts` (research.md Decision 3 — single
      helper, `BranchManager`/`SuperAdmin` only, no separate `canManageVehicles`). Activate the
      `"vehicles"` entry in `SIDEBAR_MODULES` with `href: "/vehicles"` (was `null`), and add
      `"vehicles"` to `SIDEBAR_MODULES_BY_ROLE`'s `BranchManager` array (currently
      `["shipments", "branches", "employees"]`) — `SuperAdmin` already includes `"vehicles"`, and
      `Operator` MUST NOT gain it. Add a `/vehicles` route in `src/app/AppRouter.tsx` pointing to a
      temporary placeholder element, to be replaced by the real page in US1. Depends on T002 (role
      confirmation). **Result**: done as described; `tsc -b` and ESLint clean on all Foundational
      files.

**Checkpoint**: Backend supports `onlyActive`, types, the list call, role gating, and navigation
scaffolding all exist — user story work can now begin.

---

## Phase 3: User Story 1 - Browse the fleet directory with active/inactive filtering (Priority: P1) 🎯 MVP

**Goal**: A paginated vehicle list with branch and active/inactive filters, reachable from the
sidebar (spec FR-001–FR-003).

**Independent Test**: `quickstart.md` Scenario 1.

### Implementation for User Story 1

- [X] T007 [US1] Build `src/features/vehicles/VehicleList.tsx`: title/subtitle block (same layout
      as `EmployeeList`'s un-centered header), a branch filter (options loaded via
      `branchService.getBranches(true)`, active branches only) and an active/inactive filter (both
      using the project's own `Select` component, same `ACTIVE_FILTER_OPTIONS` pattern as
      `BranchList`), a table of vehicles, and `Pagination`. Calls `getVehicles` (T005) on
      filter/page change. No row actions yet (added by later stories). Depends on T004, T005.
      **Result**: done as described.
- [X] T008 [US1] Replace the `/vehicles` placeholder in `src/app/AppRouter.tsx` with the real
      `VehicleList` (T007), inside the authenticated layout subtree (same pattern as
      `/branches`/`/employees`). Depends on T006, T007. **Result**: done — `tsc -b` and
      `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `VehicleList.tsx`'s filter effect.
- [ ] T009 [US1] Manually verify `quickstart.md` Scenario 1 ("Browse the fleet directory with
      active/inactive filtering"). **Not run by the implementer session unless a live backend +
      seeded vehicles + browser are available** — if so, note the result here; otherwise leave for
      the user per the established pattern from prior features.

**Checkpoint**: User Story 1 independently verified — a working, filterable vehicle directory
(including active/inactive from day one) is the shippable MVP slice.

---

## Phase 4: User Story 2 - View a vehicle's full details (Priority: P2)

**Goal**: A read-only detail view showing all of a vehicle's data (spec FR-004).

**Independent Test**: `quickstart.md` Scenario 2.

### Implementation for User Story 2

- [X] T010 [P] [US2] Implement `getVehicleById(id)` in `src/services/vehicleService.ts`. Depends
      on T004 for types; independent of T007–T009 (different file). **Result**: done — not
      currently called from `VehicleDetailModal` (T012 reuses the row's already-fetched
      `VehicleDto`), kept for API-surface parity, same as `getEmployeeById`/`getBranchById`.
- [X] T011 [P] [US2] Build `src/features/vehicles/VehicleDetailModal.tsx`: read-only view of a
      vehicle's plate, type, brand, model, year, maximum load capacity, and assigned branch —
      modeled on `EmployeeDetailModal`'s layout (branch name resolved via a `branchName` prop
      supplied by the caller, same split as `EmployeeDetailModal`, not looked up internally). No
      role gating beyond having reached the module. **Result**: done as described.
- [X] T012 [US2] Add a "Ver detalles" action per row in `VehicleList.tsx` (T007) that opens
      `VehicleDetailModal` (T011) using data already in the row (no extra fetch needed, since
      `getVehicles` returns full `VehicleDto`s). Depends on T007, T011. **Result**: done via a
      `DropdownMenu`/`MoreVertical` row action, same pattern as `EmployeeList.tsx`. `tsc -b` and
      `vite build` clean; only the same pre-existing accepted `react-hooks/set-state-in-effect`
      finding as T008.
- [ ] T013 [US2] Manually verify `quickstart.md` Scenario 2 ("View vehicle details").

**Checkpoint**: User Stories 1 and 2 both independently verified.

---

## Phase 5: User Story 3 - Register a new vehicle (Priority: P3)

**Goal**: A user can register a vehicle assigned to an active branch in one action (spec
FR-005–FR-008).

**Independent Test**: `quickstart.md` Scenario 3.

### Implementation for User Story 3

- [X] T014 [P] [US3] Implement `createVehicle(dto: CreateVehicleDto)` in
      `src/services/vehicleService.ts`. Depends on T004; independent of other US3 tasks.
      **Result**: done as described.
- [X] T015 [US3] Build `src/features/vehicles/VehicleForm.tsx`: shared fields (plate, type —
      `Select` with `VEHICLE_TYPE_OPTIONS` —, brand, model, year, maximum load capacity, branch —
      `Select` populated from a `branches: BranchDto[]` prop supplied by the caller, not fetched
      internally, same split as `EmployeeForm`), with `RequiredMark` on every required field
      (plate, type, brand, model, year, maximum load capacity, branch); accepts a
      `mode: "create" | "edit"` prop and an `onSubmit` callback receiving the assembled
      `CreateVehicleDto`-shaped object (no `isActive` — the edit modal appends it, same split as
      `BranchForm`/`EmployeeForm`). Client-side validation covers presence, non-future year, and
      positive max weight — uniqueness (plate) and branch-active checks are server-only (spec
      Assumptions, research.md), so those errors surface via the existing
      `ApiError`/`getErrorMessage` pattern, not pre-empted client-side. Depends on T004.
      **Result**: done as described; `year`/`maxWeightKg` are kept as string form state and
      converted/validated (`Number.isNaN`, future-year check, positive check) only on submit, same
      approach as other numeric fields elsewhere in the app.
- [X] T016 [US3] Build `src/features/vehicles/VehicleCreateModal.tsx`: fetches active branches
      itself (`getBranches(true, undefined, 1, 50)`, same pattern as `EmployeeCreateModal`) on
      open, wraps `VehicleForm` (T015) in create mode, calls `createVehicle` (T014) on submit,
      closes and signals the list to refresh on success, surfaces server errors (including
      uniqueness conflicts, FR-008) via the existing `ApiError` pattern. Modeled directly on
      `EmployeeCreateModal.tsx` — no routed page is built first (research.md Decision 5). Depends
      on T014, T015. **Result**: done as described.
- [X] T017 [US3] Add a "Nuevo vehículo" button in `VehicleList.tsx` (T007) that opens
      `VehicleCreateModal` (T016); this module has no role-based gating *within* itself beyond
      having reached it at all (research.md Decision 3 — `canViewVehicles` already gates the whole
      module including this button, same as `canViewEmployees` in Employees, unlike `BranchList`'s
      separate `canManageBranches` check). Depends on T007, T016. **Result**: done — `tsc -b` and
      `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `VehicleList.tsx`'s filter effect.
- [ ] T018 [US3] Manually verify `quickstart.md` Scenario 3 ("Register a vehicle"), including the
      duplicate plate conflict case, the future-year/non-positive-weight validation cases, and
      that `Operator` cannot reach the module at all (FR-013).

**Checkpoint**: User Stories 1–3 independently verified.

---

## Phase 6: User Story 4 - Edit an existing vehicle (Priority: P4)

**Goal**: A user can update a vehicle's data, including reassigning its branch (spec FR-009).

**Independent Test**: `quickstart.md` Scenario 4.

### Implementation for User Story 4

- [X] T019 [P] [US4] Implement `updateVehicle(id, dto: UpdateVehicleDto)` in
      `src/services/vehicleService.ts`. Depends on T004; independent of other US4 tasks.
      **Result**: done as described.
- [X] T020 [US4] Build `src/features/vehicles/VehicleEditModal.tsx`: fetches active branches
      itself on open (same pattern as `VehicleCreateModal`/`EmployeeEditModal`), reuses the row's
      already-fetched `VehicleDto` (no extra fetch — not `getVehicleById`), renders `VehicleForm`
      (T015) in edit mode pre-filled with that data (keyed by `vehicle.id` so `VehicleForm`'s
      internal state resets correctly when a different row is opened), calls `updateVehicle`
      (T019) on submit after re-attaching `isActive: vehicle.isActive` to the form's
      `CreateVehicleDto`-shaped output, closes and signals the list to refresh on success. Depends
      on T015, T019. **Result**: done as described; `year`/`maxWeightKg` are pre-filled as
      `String(vehicle.year)`/`String(vehicle.maxWeightKg)` to match `VehicleForm`'s string-typed
      numeric fields.
- [X] T021 [US4] Add an "Editar" action per row in `VehicleList.tsx` (T007) that opens
      `VehicleEditModal` (T020) with that row's `VehicleDto`. Depends on T007, T020. **Result**:
      done — `tsc -b` and `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `VehicleList.tsx`'s filter effect.
- [ ] T022 [US4] Manually verify `quickstart.md` Scenario 4 ("Edit a vehicle, including branch
      reassignment"), including the duplicate plate conflict case on edit.

**Checkpoint**: User Stories 1–4 independently verified; `toUpdateVehicleDto` (T004) is ready for
US5 to reuse.

---

## Phase 7: User Story 5 - Deactivate and reactivate a vehicle (Priority: P5)

**Goal**: A user can deactivate an active vehicle and reactivate an inactive one without
re-entering unchanged data (spec FR-010–FR-012).

**Independent Test**: `quickstart.md` Scenario 5, plus Scenario 6 (full module read-only
enforcement for `Operator`).

### Implementation for User Story 5

- [X] T023 [P] [US5] Implement `deactivateVehicle(id)` in `src/services/vehicleService.ts`.
      Depends on T004; independent of other US5 tasks. **Result**: done as described.
- [X] T024 [US5] Add "Desactivar"/"Reactivar" row actions in `VehicleList.tsx` (T007), reusing the
      existing `src/components/ConfirmDialog.tsx` via the same `toggleTarget` state pattern as
      `BranchList.tsx`: "Desactivar" confirms then calls `deactivateVehicle` (T023); "Reactivar"
      confirms then calls `updateVehicle` with the row's own `VehicleDto` mapped through
      `toUpdateVehicleDto` (T004) and `isActive: true` — no extra fetch (research.md Decision 6).
      Both **reload the list from the server** (respecting the current branch/active filters)
      after either action — the plain `BranchList` pattern, not the local-optimistic-update
      workaround Employees needed, since the active/inactive filter built in T007 makes the
      deactivated/reactivated row's disappearance/reappearance the expected, correct behavior
      rather than a problem to work around. Depends on T019 (US4, for `toUpdateVehicleDto`'s first
      real use), T023. **Result**: done exactly as planned — confirms research.md Decision 6's
      prediction that this module would need the plain `BranchList` reload pattern, not
      Employees' temporary workaround, since T003/T007 delivered a working `onlyActive` filter
      from the start. `tsc -b` and `vite build` clean; ESLint shows only the same pre-existing
      accepted `react-hooks/set-state-in-effect` finding on `VehicleList.tsx`'s filter effect.
- [ ] T025 [US5] Manually verify `quickstart.md` Scenario 5 ("Deactivate and reactivate a
      vehicle") and Scenario 6 ("Full module read-only enforcement for Operator" — confirm no
      sidebar entry, and that navigating to `/vehicles` directly does not work for `Operator`).

**Checkpoint**: All five user stories independently verified.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final quality gate

- [X] T026 Run the full quality gate: `npx tsc -b`, `npx eslint src/features/vehicles
      src/services/vehicleService.ts src/types/vehicle.ts src/types/auth.ts
      src/app/AppRouter.tsx`, and `npx vite build` from the frontend repository root; and
      `dotnet build` from `C:\Users\Angel\Documents\ShipmentTracker` for the backend change;
      confirm no new errors beyond any pre-existing, unrelated ones (constitution Principle III —
      do not fix those incidentally here). **Result**: frontend `tsc -b` clean; `vite build` clean
      (only the pre-existing >500kB chunk-size advisory); ESLint's only finding is the one
      pre-existing accepted `react-hooks/set-state-in-effect` occurrence in `VehicleList.tsx`'s
      filter effect, matching the established pattern — not fixed, per constitution Principle
      III. Backend `dotnet build` (full solution): 0 errors, 0 warnings.
- [X] T027 [P] Sweep for leftover scaffolding: confirm the Foundational placeholder element from
      T006 no longer exists anywhere, and that no unused imports were left behind across the
      files touched in this feature (frontend and backend). **Result**: confirmed — no "Vehicles
      placeholder" text remains anywhere in `src/`; no unused-import/unused-var findings from
      `tsc -b` or ESLint across any touched file, frontend or backend.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: T005 depends on T003 (backend) and T004; T006 depends on T002 —
  BLOCKS all user stories.
- **User Stories (Phase 3–7)**: All depend on Foundational (Phase 2) completion.
  - US1 (T007–T009) — the MVP slice, no dependency on US2–US5.
  - US2 (T010–T013) depends on US1's `VehicleList.tsx` existing (T007) to attach its "Ver
    detalles" action, but its service/modal work (T010/T011) is independent and can start
    immediately after Foundational.
  - US3 (T014–T018) depends on US1's `VehicleList.tsx` (T007) for the "Nuevo vehículo" entry
    point, but its service/form/modal work (T014/T015) is independent and can start immediately
    after Foundational.
  - US4 (T019–T022) similarly depends on `VehicleList.tsx` (T007) for its "Editar" entry point and
    reuses US3's `VehicleForm` (T015) — cannot start its `VehicleForm` usage before US3's T015
    lands, though `updateVehicle` (T019) itself is independent.
  - **US5 depends on US4**: T024 reuses the `toUpdateVehicleDto` helper (T004, Foundational) the
    same way T019 (US4) first put it to real use — mirrors how Branches' and Employees' US5
    depended on their US4, to avoid duplicating that mapping logic.
- **Polish (Phase 8)**: Depends on all five user stories being verified.

### Parallel Opportunities

- T004 (types) can start in parallel with T003 (backend fix) — different repos, no shared
  dependency until T005 needs both.
- T010/T011 (US2), T014 (US3), T019 (US4), T023 (US5) can all run in parallel with each other and
  with US1's T007 once Foundational is done — each touches a different file with no
  cross-dependency until their respective "wire into `VehicleList`/`VehicleForm`" tasks.

---

## Parallel Example: Right after Foundational

```bash
Task: "Build VehicleList.tsx (US1)"
Task: "Implement getVehicleById in vehicleService.ts (US2)"
Task: "Build VehicleDetailModal.tsx (US2)"
Task: "Implement createVehicle in vehicleService.ts (US3)"
Task: "Implement updateVehicle in vehicleService.ts (US4)"
Task: "Implement deactivateVehicle in vehicleService.ts (US5)"
```

All of the above touch different files and have no dependency on one another — only the "wire
into VehicleList" / "wire into VehicleForm" tasks that follow need to happen in story-priority
order. `ConfirmDialog` is not listed since it already exists from the Branches feature.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational) — including the backend `onlyActive` fix
   (T003), which is a hard prerequisite for a correct MVP here (unlike Employees, where the
   equivalent fix came later).
2. Complete Phase 3 (US1: browse the fleet directory).
3. **STOP and VALIDATE**: a filterable (branch + active/inactive), paginated vehicle directory
   reachable from the sidebar (for `BranchManager`/`SuperAdmin` only) is a fully working,
   demonstrable slice on its own.

### Incremental Delivery

1. Setup + Foundational → backend fix, types, list call, role gating, navigation scaffold ready.
2. US1 (T007–T009) → MVP: directory works, with active/inactive filtering from day one. Demo-able.
3. US2 (T010–T013) → detail view added.
4. US3 (T014–T018) → registration added; `VehicleForm` now exists for US4 to reuse.
5. US4 (T019–T022) → editing added, including `toUpdateVehicleDto`'s first real use.
6. US5 (T023–T025) → deactivate/reactivate added, reusing US4's mapping helper, with a plain
   server-reload pattern rather than a temporary workaround.
7. Polish (T026–T027) → final quality gate (frontend + backend), scaffolding cleanup.

## Notes

- This is the first of the four modules where the frontend starts completely empty — no partial
  `types/vehicle.ts` or `vehicleService.ts` to extend, unlike Employees. T004/T005 create both
  from scratch, directly in their final shape.
- `vehicleService.ts` grows one function per story (T005 → T010 → T014 → T019 → T023), consistent
  with how the other three services grew, and with constitution Principle III (small, reversible
  changes).
- `VehicleForm.tsx` is built once in US3 and reused unmodified by US4 — same "no duplicated
  validation logic between create and edit" outcome as `BranchForm.tsx`/`EmployeeForm.tsx`.
- T003 is the only backend task in this entire feature, deliberately scoped to the exact three
  files and one filter expression research.md Decision 1 identified — no other Vehicles backend
  behavior changes as part of this feature.
- Commit per task or small logical group, keeping each user story's slice (and the backend fix)
  as its own independently revertible commit, per constitution Principle III.
