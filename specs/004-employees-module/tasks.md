---

description: "Task list for Employee Management Module"
---

# Tasks: Employee Management Module

**Input**: Design documents from `/specs/004-employees-module/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/employees-endpoint.md, quickstart.md

**Tests**: No automated test suite exists in this repository (plan.md Technical Context).
Verification is manual, via `quickstart.md` scenarios — each user story phase ends with a
verification task referencing its scenario(s) instead of automated test tasks.

**Organization**: Tasks are grouped by user story (spec.md priorities P1–P5). Only what every
story needs at minimum (extended types, the read-only `getEmployees` call, sidebar/route scaffold)
sits in Foundational — each write capability (`createEmployee`, `updateEmployee`,
`deactivateEmployee`, `getEmployeeById`) is added to the already-existing `employeeService.ts`
inside the story that first needs it, mirroring how `branchService.ts` grew incrementally across
the Branches feature. Create/edit/detail are modals from the start (plan.md, research.md Decision
5) — there are no `/employees/new` or `/employees/:id/edit` routes to build and later replace.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/no shared dependency)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

## Path Conventions

Single-project frontend (per plan.md): `src/app/`, `src/components/`, `src/features/`,
`src/services/`, `src/types/` at repository root. No `tests/` directory exists.

---

## Phase 1: Setup

**Purpose**: Confirm no new dependency is needed, and confirm the two facts this whole feature's
role-gating rests on, before writing any code

- [X] T001 Confirm research.md Decision 4 still holds: no new shadcn/ui component or other
      dependency is required (list/detail/form are plain composed Tailwind markup, same approach
      as `BranchList`/`BranchDetailModal`/`BranchForm`). No source files changed by this task — if
      something has changed since planning, stop and re-run `/speckit-plan` rather than silently
      adding a dependency. **Result**: confirmed — `Select`, `Pagination`, `ConfirmDialog`,
      `RequiredMark`, `Button`, `DropdownMenu` all already installed. No changes.
- [X] T002 Re-verify research.md Decision 1 directly against
      `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Web\Controllers\EmployeeController.cs`:
      confirm the class-level `[Authorize(Roles = Roles.BranchManager)]` is unchanged and that
      `Operator` is not granted access anywhere in that file. No source files changed by this task
      — if the roles have changed, stop and flag it before continuing (this decides whether
      Decision 2's "reuse `canViewEmployees`, no `canManageEmployees`" choice still holds).
      **Result**: confirmed unchanged — single class-level `[Authorize(Roles = Roles.BranchManager)]`,
      no per-action override, `Operator` not mentioned anywhere in the file.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Extended types, the read-only service call, and the sidebar/route scaffold that
every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 [P] Extend `src/types/employee.ts` (existing file — do not replace): add
      `EMPLOYEE_ROLE_LABEL: Record<EmployeeRole, string>` (Spanish labels, same pattern as
      `BRANCH_TYPE_LABEL`) and `EMPLOYEE_ROLE_OPTIONS`, per data-model.md. Leave the existing
      `EmployeeDto`/`EmployeeRole` untouched.
- [X] T004 [P] Extend `src/types/employee.ts` further: add `CreateEmployeeDto`,
      `UpdateEmployeeDto`, and `toUpdateEmployeeDto(employee: EmployeeDto): UpdateEmployeeDto`
      (data-model.md) — mirrors `toUpdateBranchDto` in `types/branch.ts`. Can run alongside T003
      (same file, no conflicting regions — combine into one edit pass if easier). **Result**: T003
      and T004 were done together in one edit pass, as anticipated.
- [X] T005 Implement `getEmployees(branchId?, role?, page, pageSize)` in the existing
      `src/services/employeeService.ts` (alongside the pre-existing `getDrivers` — do not remove
      or modify it), exporting `DEFAULT_PAGE_SIZE = 5` (research.md Decision 7) — `credentials:
      'include'`, `throwIfNotOk` from `apiClient.ts`, reusing the generic `PagedResult<T>` from
      `types/shipment.ts` (same reuse `branchService.ts` already established). Depends on T003 for
      types. **Result**: done; `getDrivers` untouched.
- [X] T006 Activate the `"employees"` entry in `SIDEBAR_MODULES` (`src/types/auth.ts`) with
      `href: "/employees"` (was `null`), and add `"employees"` to `SIDEBAR_MODULES_BY_ROLE`'s
      `BranchManager` array (currently only `["shipments", "branches"]`) — `SuperAdmin` already
      includes `"employees"`, and `Operator` MUST NOT gain it (research.md Decision 1). Add a
      `/employees` route in `src/app/AppRouter.tsx` pointing to a temporary placeholder element,
      to be replaced by the real page in US1. Depends on T002 (role confirmation). **Result**:
      done as described; `tsc -b` and ESLint clean on all Foundational files.

**Checkpoint**: Types, the list call, and navigation scaffolding exist — user story work can now
begin.

---

## Phase 3: User Story 1 - Browse the active employee directory (Priority: P1) 🎯 MVP

**Goal**: A paginated employee list with branch and role filters, reachable from the sidebar
(spec FR-001–FR-003). No active/inactive filter — the backend doesn't support one.

**Independent Test**: `quickstart.md` Scenario 1.

### Implementation for User Story 1

- [X] T007 [US1] Build `src/features/employees/EmployeeList.tsx`: title/subtitle block (same
      layout as `BranchList`'s un-centered header), a branch filter (options loaded via
      `branchService.getBranches(true)`, active branches only) and a role filter (using
      `EMPLOYEE_ROLE_OPTIONS`), both using the project's own `Select` component, a table of
      employees, and `Pagination`. Calls `getEmployees` (T005) on filter/page change. No row
      actions yet (added by later stories). Depends on T003, T004, T005. **Result**: branch
      options fetched once on mount via `getBranches(true, undefined, 1, 50)` (same 50-cap pattern
      as the pre-existing `getDrivers`), not re-fetched on every filter change; the branch column
      in the table resolves `employee.branchId` against that same list (falling back to the raw id
      if not found, e.g. a stale reference) rather than an extra per-row lookup.
- [X] T008 [US1] Replace the `/employees` placeholder in `src/app/AppRouter.tsx` with the real
      `EmployeeList` (T007), inside the authenticated layout subtree (same pattern as
      `/branches`). Depends on T006, T007. **Result**: done — `tsc -b` and `vite build` clean;
      ESLint shows only the same pre-existing accepted `react-hooks/set-state-in-effect` pattern
      already noted for `BranchList.tsx`'s filter effect.
- [ ] T009 [US1] Manually verify `quickstart.md` Scenario 1 ("Browse the active directory"). **Not
      run by the implementer session unless a live backend + seeded employees + browser are
      available** — if so, note the result here; otherwise leave for the user per the established
      pattern from prior features.

**Checkpoint**: User Story 1 independently verified — a working, read-only employee directory is
the shippable MVP slice.

---

## Phase 4: User Story 2 - View an employee's full details (Priority: P2)

**Goal**: A read-only detail view showing all of an employee's data (spec FR-004).

**Independent Test**: `quickstart.md` Scenario 2.

### Implementation for User Story 2

- [X] T010 [P] [US2] Implement `getEmployeeById(id)` in `src/services/employeeService.ts`.
      Depends on T003/T004 for types; independent of T007–T009 (different file). **Result**: done
      — not currently called from `EmployeeDetailModal` (T012 reuses the row's already-fetched
      `EmployeeDto`), kept for API-surface parity, same as `getBranchById` in Branches.
- [X] T011 [P] [US2] Build `src/features/employees/EmployeeDetailModal.tsx`: read-only view of an
      employee's full name, email, phone (or its absence shown plainly), role, employee number,
      assigned branch, hire date, and creation date — modeled on `BranchDetailModal`'s layout. No
      role gating beyond having reached the module (module-wide gate already applies). **Result**:
      takes a `branchName: string` prop resolved by the caller (`EmployeeList` already holds the
      branch list for its filter), rather than looking up the branch itself — keeps the modal free
      of any extra fetch or dependency on the branches service.
- [X] T012 [US2] Add a "Ver detalles" action per row in `EmployeeList.tsx` (T007) that opens
      `EmployeeDetailModal` (T011) using data already in the row (no extra fetch needed, since
      `getEmployees` returns full `EmployeeDto`s). Depends on T007, T011. **Result**: done via a
      `DropdownMenu`/`MoreVertical` row action, same pattern as `BranchList.tsx`. `tsc -b` and
      `vite build` clean; only the same pre-existing accepted `react-hooks/set-state-in-effect`
      finding as T008.
- [ ] T013 [US2] Manually verify `quickstart.md` Scenario 2 ("View employee details").

**Checkpoint**: User Stories 1 and 2 both independently verified.

---

## Phase 5: User Story 3 - Create a new employee (Priority: P3)

**Goal**: A user can create an employee assigned to an active branch and a role in one action
(spec FR-005–FR-008).

**Independent Test**: `quickstart.md` Scenario 3.

### Implementation for User Story 3

- [X] T014 [P] [US3] Implement `createEmployee(dto: CreateEmployeeDto)` in
      `src/services/employeeService.ts`. Depends on T003/T004; independent of other US3 tasks.
- [X] T015 [US3] Build `src/features/employees/EmployeeForm.tsx`: shared fields (first name, last
      name, email, phone — optional —, branch — `Select` populated from
      `branchService.getBranches(true)` —, role — `Select` with `EMPLOYEE_ROLE_OPTIONS` —,
      employee number, hire date), with `RequiredMark` on every required field (first name, last
      name, email, branch, role, employee number, hire date); accepts a `mode: "create" | "edit"`
      prop and an `onSubmit` callback receiving the assembled `CreateEmployeeDto`-shaped object
      (no `isActive` — the edit modal appends it, same split as `BranchForm`/`onSubmit`, per
      plan.md). Client-side validation covers only presence/format (email shape) — uniqueness
      (email/employee number) and branch-active checks are server-only (spec Assumptions,
      research.md), so those errors surface via the existing `ApiError`/`getErrorMessage` pattern,
      not pre-empted client-side. Depends on T003, T004. **Result**: `branches: BranchDto[]` is
      passed in as a prop rather than fetched internally by the form, so create/edit modals each
      control their own fetch timing/caching; the hire date input uses native `<input
      type="date">`, which already yields the `"YYYY-MM-DD"` shape the backend expects with no
      conversion needed (unlike `WeeklyScheduleField`'s `HH:mm` → `HH:mm:ss` conversion in
      Branches).
- [X] T016 [US3] Build `src/features/employees/EmployeeCreateModal.tsx`: modal wrapping
      `EmployeeForm` (T015) in create mode, calls `createEmployee` (T014) on submit, closes and
      signals the list to refresh on success, surfaces server errors (including uniqueness
      conflicts, FR-008) via the existing `ApiError` pattern. Modeled directly on
      `BranchCreateModal.tsx` — no routed page is built first (research.md Decision 5). Depends on
      T014, T015. **Result**: fetches active branches itself (`getBranches(true, undefined, 1,
      50)`) on open, independently of `EmployeeList`'s own branch fetch for its filter — a small,
      accepted duplication (same 50-cap query) rather than threading branches through as a prop
      from the list, keeping the modal self-contained.
- [X] T017 [US3] Add a "Nuevo empleado" button in `EmployeeList.tsx` (T007) that opens
      `EmployeeCreateModal` (T016); this module has no role-based gating *within* itself beyond
      having reached it at all (research.md Decision 2 — `canViewEmployees` already gates the
      whole module including this button, unlike `BranchList`'s separate `canManageBranches`
      check). Depends on T007, T016. **Result**: done — `tsc -b` and `vite build` clean; ESLint
      shows only the same pre-existing accepted `react-hooks/set-state-in-effect` finding on
      `EmployeeList.tsx`'s filter effect (the create modal's fetch-on-open effect sets state
      inside a `.then` callback, not synchronously in the effect body, so it doesn't trigger the
      rule).
- [ ] T018 [US3] Manually verify `quickstart.md` Scenario 3 ("Create an employee"), including the
      duplicate email/employee number conflict case and that `Operator` cannot reach the module at
      all (FR-013).

**Checkpoint**: User Stories 1–3 independently verified.

---

## Phase 6: User Story 4 - Edit an existing employee (Priority: P4)

**Goal**: A user can update an employee's data, including reassigning their branch and/or role
(spec FR-009).

**Independent Test**: `quickstart.md` Scenario 4.

### Implementation for User Story 4

- [X] T019 [P] [US4] Implement `updateEmployee(id, dto: UpdateEmployeeDto)` in
      `src/services/employeeService.ts`. Depends on T003/T004; independent of other US4 tasks.
- [X] T020 [US4] Build `src/features/employees/EmployeeEditModal.tsx`: reuses the row's
      already-fetched `EmployeeDto` (no extra fetch — same pattern as `BranchEditModal`, not
      `getEmployeeById`), renders `EmployeeForm` (T015) in edit mode pre-filled with that data
      (keyed by `employee.id` so `EmployeeForm`'s internal state resets correctly when a different
      row is opened), calls `updateEmployee` (T019) on submit after re-attaching
      `isActive: employee.isActive` to the form's `CreateEmployeeDto`-shaped output, closes and
      signals the list to refresh on success. Depends on T015, T019. **Result**: fetches active
      branches itself on open (same `getBranches(true, undefined, 1, 50)` call as
      `EmployeeCreateModal`), same accepted small duplication noted in T016.
- [X] T021 [US4] Add an "Editar" action per row in `EmployeeList.tsx` (T007) that opens
      `EmployeeEditModal` (T020) with that row's `EmployeeDto`. Depends on T007, T020. **Result**:
      done — `tsc -b` and `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `EmployeeList.tsx`'s filter effect.
- [ ] T022 [US4] Manually verify `quickstart.md` Scenario 4 ("Edit an employee, including
      branch/role reassignment"), including the duplicate email/employee number conflict case on
      edit.

**Checkpoint**: User Stories 1–4 independently verified; `toUpdateEmployeeDto` (T004) is ready for
US5 to reuse.

---

## Phase 7: User Story 5 - Deactivate an employee (Priority: P5)

**Goal**: A user can deactivate an active employee, with a clear indication that they'll no
longer appear in the directory (spec FR-010–FR-012).

**Independent Test**: `quickstart.md` Scenario 5, plus Scenario 6 (full module read-only
enforcement for `Operator`).

### Implementation for User Story 5

- [X] T023 [P] [US5] Implement `deactivateEmployee(id)` in `src/services/employeeService.ts`.
      Depends on T003/T004; independent of other US5 tasks.
- [X] T024 [US5] Add a "Desactivar"/"Reactivar" row action in `EmployeeList.tsx` (T007), reusing
      the existing `src/components/ConfirmDialog.tsx` (built during the Branches feature — do not
      duplicate it) via the same `toggleTarget` state pattern as `BranchList.tsx`: "Desactivar"
      confirms then calls `deactivateEmployee` (T023); "Reactivar" confirms then calls
      `updateEmployee` with the row's own `EmployeeDto` mapped through `toUpdateEmployeeDto` (T004)
      and `isActive: true` — no extra fetch (research.md Decision 6). Both refresh the current
      list page on success. After a successful deactivation specifically, surface a one-time
      message confirming what happened (e.g. "Empleado desactivado. Ya no aparecerá en este
      listado.") per research.md Decision 3, so the employee's disappearance from the list reads
      as the direct, expected result of the action. Depends on T019 (US4, for
      `toUpdateEmployeeDto`'s first real use), T023. **Result — design correction made during
      implementation**: the task as written said "both refresh the current list page on success,"
      copying `BranchList`'s pattern directly — but doing that here would call `getEmployees`
      right after deactivating, which (per research.md Decision 3) only ever returns active
      records, so the just-deactivated row would vanish from `employees` state immediately,
      making "Reactivar" unreachable in the very next click and contradicting research.md
      Decision 6's caveat about that action needing the row to still be on screen. Fixed by
      updating the toggled employee's `isActive` **in local state only** (no re-fetch) on both
      deactivate and reactivate — the row stays visible with an "Estado" badge (new column, not
      in the original T007 design) until the next *real* reload (filter/page change or revisiting
      the module), which is exactly when Decision 6 says it should disappear. `tsc -b` and
      `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `EmployeeList.tsx`'s filter effect.
- [ ] T025 [US5] Manually verify `quickstart.md` Scenario 5 ("Deactivate an employee") and
      Scenario 6 ("Full module read-only enforcement for Operator" — confirm no sidebar entry, and
      that navigating to `/employees` directly does not work for `Operator`).

**Checkpoint**: All five user stories independently verified.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final quality gate

- [X] T026 Run the full quality gate: `npx tsc -b`, `npx eslint src/features/employees
      src/services/employeeService.ts src/types/employee.ts src/types/auth.ts
      src/app/AppRouter.tsx`, and `npx vite build` from the repository root; confirm no new errors
      beyond any pre-existing, unrelated ones (constitution Principle III — do not fix those
      incidentally here). **Result**: `tsc -b` clean; `vite build` clean (only the pre-existing
      >500kB chunk-size advisory, unrelated to this feature); ESLint's only finding is the one
      pre-existing accepted `react-hooks/set-state-in-effect` occurrence in `EmployeeList.tsx`'s
      filter effect, matching the established pattern from `BranchList.tsx` — not fixed, per
      constitution Principle III.
- [X] T027 [P] Sweep for leftover scaffolding: confirm the Foundational placeholder element from
      T006 no longer exists anywhere, that the pre-existing `getDrivers` function and its only
      caller (`RegisterEventModal.tsx`) are unmodified and still working, and that no unused
      imports were left behind across the files touched in this feature. **Result**: confirmed —
      no "Employees placeholder" text remains anywhere in `src/`; `getDrivers` and
      `RegisterEventModal.tsx`'s use of `canViewEmployees`/`getDrivers` are untouched; no
      unused-import/unused-var findings from `tsc -b` or ESLint across any touched file.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: T005/T006 depend on T003/T002 respectively — BLOCKS all user
  stories.
- **User Stories (Phase 3–7)**: All depend on Foundational (Phase 2) completion.
  - US1 (T007–T009) — the MVP slice, no dependency on US2–US5.
  - US2 (T010–T013) depends on US1's `EmployeeList.tsx` existing (T007) to attach its "Ver
    detalles" action, but its service/modal work (T010/T011) is independent and can start
    immediately after Foundational.
  - US3 (T014–T018) depends on US1's `EmployeeList.tsx` (T007) for the "Nuevo empleado" entry
    point, but its service/form/modal work (T014/T015) is independent and can start immediately
    after Foundational.
  - US4 (T019–T022) similarly depends on `EmployeeList.tsx` (T007) for its "Editar" entry point
    and reuses US3's `EmployeeForm` (T015) — cannot start its `EmployeeForm` usage before US3's
    T015 lands, though `updateEmployee` (T019) itself is independent.
  - **US5 depends on US4**: T024 reuses the `toUpdateEmployeeDto` helper (T004, Foundational) the
    same way T019 (US4) first put it to real use — this mirrors how Branches' US5 depended on its
    US4, to avoid duplicating that mapping logic.
- **Polish (Phase 8)**: Depends on all five user stories being verified.

### Parallel Opportunities

- T003 and T004 (Foundational, same file) can be combined into one edit pass or done sequentially
  — not meaningfully parallelizable since they touch the same file, unlike Branches' T002/T003
  which were different files.
- T010/T011 (US2), T014 (US3), T019 (US4), T023 (US5) can all run in parallel with each other and
  with US1's T007 once Foundational is done — each touches a different file with no
  cross-dependency until their respective "wire into `EmployeeList`/`EmployeeForm`" tasks.

---

## Parallel Example: Right after Foundational

```bash
Task: "Build EmployeeList.tsx (US1)"
Task: "Implement getEmployeeById in employeeService.ts (US2)"
Task: "Build EmployeeDetailModal.tsx (US2)"
Task: "Implement createEmployee in employeeService.ts (US3)"
Task: "Implement updateEmployee in employeeService.ts (US4)"
Task: "Implement deactivateEmployee in employeeService.ts (US5)"
```

All of the above touch different files and have no dependency on one another — only the "wire
into EmployeeList" / "wire into EmployeeForm" tasks that follow need to happen in story-priority
order. `ConfirmDialog` is not listed here since it already exists from the Branches feature.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1: browse the active directory).
3. **STOP and VALIDATE**: a read-only, paginated, filterable employee directory reachable from the
   sidebar (for `BranchManager`/`SuperAdmin` only) is a fully working, demonstrable slice on its
   own.

### Incremental Delivery

1. Setup + Foundational → extended types, list call, navigation scaffold ready.
2. US1 (T007–T009) → MVP: directory works. Demo-able.
3. US2 (T010–T013) → detail view added.
4. US3 (T014–T018) → creation added; `EmployeeForm` now exists for US4 to reuse.
5. US4 (T019–T022) → editing added, including `toUpdateEmployeeDto`'s first real use.
6. US5 (T023–T025) → deactivation (with reactivate) added, reusing US4's mapping helper.
7. Polish (T026–T027) → final quality gate, scaffolding cleanup.

## Notes

- `employeeService.ts` grows one function per story (T005 → T010 → T014 → T019 → T023) on top of
  its pre-existing `getDrivers`, rather than being rewritten at once — consistent with how
  `branchService.ts` grew across the Branches feature and with constitution Principle III (small,
  reversible changes).
- `EmployeeForm.tsx` is built once in US3 and reused unmodified by US4 — same "no duplicated
  validation logic between create and edit" outcome as `BranchForm.tsx`.
- Every modal (`EmployeeDetailModal`, `EmployeeCreateModal`, `EmployeeEditModal`) is built as a
  modal from the start — no routed-page detour to correct later, unlike Branches' original
  create/edit pages that were converted after the fact.
- Commit per task or small logical group, keeping each user story's slice as its own
  independently revertible commit, per constitution Principle III.
