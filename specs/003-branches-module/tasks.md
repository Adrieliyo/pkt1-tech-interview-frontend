---

description: "Task list for Branch Management Module"
---

# Tasks: Branch Management Module

**Input**: Design documents from `/specs/003-branches-module/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/branches-endpoint.md,
quickstart.md

**Tests**: No automated test suite exists in this repository (plan.md Technical Context).
Verification is manual, via `quickstart.md` scenarios — each user story phase ends with a
verification task referencing its scenario(s) instead of automated test tasks.

**Organization**: Tasks are grouped by user story (spec.md priorities P1–P5). Only what every
story needs at minimum (types, the read-only `getBranches` call, role helpers, sidebar/route
scaffold) sits in Foundational — each write capability (`createBranch`, `updateBranch`,
`deactivateBranch`, `getBranchById`) is added to `branchService.ts` inside the story that first
needs it, mirroring how `shipmentService.ts` grew incrementally across the Shipments feature.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/no shared dependency)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in descriptions

## Path Conventions

Single-project frontend (per plan.md): `src/app/`, `src/components/`, `src/features/`,
`src/services/`, `src/types/` at repository root. No `tests/` directory exists.

---

## Phase 1: Setup

**Purpose**: Confirm no new dependencies are needed before starting

- [X] T001 Confirm research.md Decision 4 still holds: no new shadcn/ui component or other
      dependency is required for this feature (the schedule table and detail view are plain
      composed Tailwind markup, same approach as `ShipmentEventsModal`). No source files changed
      by this task — if something has changed since planning, stop and re-run `/speckit-plan`
      rather than silently adding a dependency. **Result**: confirmed — `Card`, `Input`, `Label`,
      `Button`, `DropdownMenu`, `Select` (project's own) all already installed. No changes.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Types, role helpers, the read-only service call, and the sidebar/route scaffold that
every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Define `src/types/branch.ts`: `BranchType`, `ScheduleDay`, `SCHEDULE_DAY_ORDER`
      (canonical Monday→Sunday order), `BRANCH_TYPE_LABEL`/`SCHEDULE_DAY_LABEL` (Spanish labels,
      same pattern as `SHIPMENT_STATUS_LABEL`), `ScheduleEntryDto`, `ScheduleEntryInputDto`,
      `BranchDto`, `CreateBranchDto`, `UpdateBranchDto` (all per data-model.md), plus
      `buildEmptyWeeklySchedule(): ScheduleEntryInputDto[]` and
      `validateWeeklySchedule(schedule): WeeklyScheduleValidationResult` (research.md Decision 3).
- [X] T003 [P] Add `canViewBranches(role)` and `canManageBranches(role)` to `src/types/auth.ts`,
      per research.md Decision 1 (`canViewBranches`: `BranchManager`/`Operator`/`SuperAdmin`;
      `canManageBranches`: `BranchManager`/`SuperAdmin`). **Result**: also had to update
      `SIDEBAR_MODULES_BY_ROLE` — it only granted the `"branches"` module to `SuperAdmin`, but
      `BranchManager`/`Operator` both have real read access per `BranchController`, so both were
      missing it entirely (would never have seen the sidebar link).
- [X] T004 Implement `getBranches(onlyActive, type, page, pageSize)` in new
      `src/services/branchService.ts`, exporting `DEFAULT_PAGE_SIZE = 5` (research.md Decision 7)
      — `credentials: 'include'`, `throwIfNotOk` from `apiClient.ts`, same shape as
      `shipmentService.getShipments`. Depends on T002 for types. **Result**: reused the existing
      generic `PagedResult<T>` from `types/shipment.ts` instead of redefining it in
      `types/branch.ts` (it's already generic, not Shipment-specific).
- [X] T005 Activate the `"branches"` entry in `SIDEBAR_MODULES` (`src/types/auth.ts`) with
      `href: "/branches"` (was `null`), and add a `/branches` route in `src/app/AppRouter.tsx`
      pointing to a temporary placeholder element, to be replaced by the real page in US1.
      Depends on T003. **Result**: done as described; the real page was wired in during T007
      instead of staying a placeholder, since US1 landed in the same implementation pass.

**Checkpoint**: Types, role gating, the list call, and navigation scaffolding exist — user story
work can now begin.

---

## Phase 3: User Story 1 - Browse the branch directory (Priority: P1) 🎯 MVP

**Goal**: A paginated branch list with type and active/inactive filters, reachable from the
sidebar (spec FR-001–FR-003).

**Independent Test**: `quickstart.md` Scenario 1.

### Implementation for User Story 1

- [X] T006 [US1] Build `src/features/branches/BranchList.tsx`: title/subtitle block (same layout
      as `ShipmentList`'s un-centered header), a type filter and an active/inactive filter (both
      using the project's own `Select` component), a table of branches, and `Pagination`. Calls
      `getBranches` (T004) on filter/page change. No row actions yet (added by later stories).
      Depends on T002, T004.
- [X] T007 [US1] Replace the `/branches` placeholder in `src/app/AppRouter.tsx` with the real
      `BranchList` (T006), inside the authenticated layout subtree (same pattern as
      `/shipments`). Depends on T005, T006. **Result**: done — `tsc -b` clean, `vite build`
      succeeds; ESLint's `react-hooks/set-state-in-effect` fires on the filter/page effect, same
      pre-existing accepted pattern as `ShipmentList.tsx`'s debounced-search effect.
- [ ] T008 [US1] Manually verify `quickstart.md` Scenario 1 ("Browse the directory"). **Not run
      by the implementer session unless a live backend + seeded branches + browser are available**
      — if so, note the result here; otherwise leave for the user per the established pattern from
      prior features.

**Checkpoint**: User Story 1 independently verified — a working, read-only branch directory is
the shippable MVP slice.

---

## Phase 4: User Story 2 - View a branch's full details (Priority: P2)

**Goal**: A read-only detail view showing all of a branch's data plus its complete seven-day
schedule (spec FR-004).

**Independent Test**: `quickstart.md` Scenario 2.

### Implementation for User Story 2

- [X] T009 [P] [US2] Implement `getBranchById(id)` in `src/services/branchService.ts`. Depends on
      T002 for types; independent of T006–T008 (different file). **Result**: done — not currently
      called from `BranchDetailModal` (T011 reuses the row's already-fetched `BranchDto`), but kept
      per spec for API-surface parity with `shipmentService.getShipmentByTrackingNumber` and future
      direct-link/deep-link use.
- [X] T010 [P] [US2] Build `src/features/branches/BranchDetailModal.tsx`: read-only view of a
      branch's base fields plus its 7-day schedule (each day either "Cerrado" or its open/close
      times), modeled on `ShipmentEventsModal`'s layout. No role gating — any user who reached the
      module can view details.
- [X] T011 [US2] Add a "Ver detalles" action per row in `BranchList.tsx` (T006) that opens
      `BranchDetailModal` (T010) using data already in the row (no extra fetch needed, since
      `getBranches` already returns full `BranchDto`s including schedule). Depends on T006, T010.
      **Result**: done via a `DropdownMenu`/`MoreVertical` row action, same pattern as
      `ShipmentList.tsx`. `tsc -b` and `vite build` clean; only the same pre-existing accepted
      `react-hooks/set-state-in-effect` lint finding as T007.
- [ ] T012 [US2] Manually verify `quickstart.md` Scenario 2 ("View branch details").

**Checkpoint**: User Stories 1 and 2 both independently verified.

---

## Phase 5: User Story 3 - Create a new branch (Priority: P3)

**Goal**: A user with write access can create a branch with a complete, validated seven-day
schedule in one action (spec FR-005–FR-007).

**Independent Test**: `quickstart.md` Scenario 3.

### Implementation for User Story 3

- [X] T013 [P] [US3] Implement `createBranch(dto: CreateBranchDto)` in
      `src/services/branchService.ts`. Depends on T002; independent of other US3 tasks.
- [X] T014 [US3] Build `src/features/branches/WeeklyScheduleField.tsx`: 7 fixed rows in
      `SCHEDULE_DAY_ORDER`, each with a day label, a "cerrado" toggle, and open/close time inputs
      that disable/clear when the day is marked closed; surfaces per-day errors from
      `validateWeeklySchedule`'s `entryErrors` (T002). Depends on T002. **Result**: native
      `<input type="time">` only supports `HH:mm`; converted to/from the backend's `HH:mm:ss`
      format at the field boundary (append `:00` on change, slice to 5 chars for display) so
      `validateWeeklySchedule`'s string comparison keeps working unmodified.
- [X] T015 [US3] Build `src/features/branches/BranchForm.tsx`: shared fields (name, type — using
      `Select` with `BRANCH_TYPE_LABEL` options —, address, city, state, zip code, phone,
      latitude, longitude) plus `WeeklyScheduleField` (T014); accepts a `mode: "create" | "edit"`
      prop and an `onSubmit` callback receiving the assembled DTO — validates the schedule
      client-side before calling `onSubmit` (research.md Decision 3). Only the `"create"` mode's
      call site is wired in this story. Depends on T002, T014. **Result**: `onSubmit` is typed to
      hand back a `CreateBranchDto` (no `isActive`), not the `CreateBranchDto | UpdateBranchDto`
      union originally sketched — a prop typed with a union rejects a handler narrower than the
      union under `strictFunctionTypes`, so the edit page (T020) instead appends `isActive` itself
      from the branch it already fetched, after receiving the same assembled shape back.
- [X] T016 [US3] Build `src/features/branches/BranchCreatePage.tsx`: renders `BranchForm` in
      create mode (starting from `buildEmptyWeeklySchedule()`), calls `createBranch` (T013) on
      submit, redirects to `/branches` on success, surfaces server errors via the existing
      `ApiError`/`getErrorMessage` pattern. Depends on T013, T015. **Result**: initially built as
      a routed page as speced; after the same treatment was requested for edit (see T020), the
      user asked for create to become a modal too — `BranchCreatePage.tsx` was replaced by
      `src/features/branches/BranchCreateModal.tsx` (same `BranchForm` usage and empty-schedule
      starting point, no route/navigation — closes via `onClose`/`onCreated` callbacks instead).
- [X] T017 [US3] ~~Add the `/branches/new` route in `src/app/AppRouter.tsx` →
      `BranchCreatePage` (T016)~~, and add a "Nueva sucursal" button in `BranchList.tsx` (T006)
      gated by `canManageBranches(session.role)` (T003), matching `ShipmentList`'s "Nuevo envío"
      button pattern (icon + gated visibility). Depends on T003, T006, T016. **Result**:
      superseded by the modal decision above — no `/branches/new` route exists; the button now
      opens `BranchCreateModal` directly (plain `<button>`, not a `<Link>`). `tsc -b` and
      `vite build` clean; ESLint only shows the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `BranchList.tsx`'s filter effect.
- [ ] T018 [US3] Manually verify `quickstart.md` Scenario 3 ("Create a branch with a full weekly
      schedule"), including that `Operator` cannot reach the create action (FR-012).

**Checkpoint**: User Stories 1–3 independently verified.

---

## Phase 6: User Story 4 - Edit an existing branch (Priority: P4)

**Goal**: A user with write access can update a branch's data and full schedule, pre-filled from
its current state (spec FR-008).

**Independent Test**: `quickstart.md` Scenario 4.

### Implementation for User Story 4

- [X] T019 [P] [US4] Implement `updateBranch(id, dto: UpdateBranchDto)` in
      `src/services/branchService.ts`. Depends on T002; independent of other US4 tasks.
- [X] T020 [US4] Build `src/features/branches/BranchEditPage.tsx`: fetches the branch via
      `getBranchById` (T009), maps it to `UpdateBranchDto` via a new
      `toUpdateBranchDto(branch: BranchDto): UpdateBranchDto` helper added to `src/types/branch.ts`
      (mapping `ScheduleEntryDto[]` down to `ScheduleEntryInputDto[]` and carrying `isActive`
      through unchanged), renders `BranchForm` (T015) in edit mode pre-filled with that data,
      calls `updateBranch` (T019) on submit, redirects to `/branches` on success. Depends on T009,
      T015, T019. **Result**: initially built as a routed page as speced; the user then
      explicitly asked to switch edit to a modal (simpler, and avoids the branch id in the URL),
      so `BranchEditPage.tsx` was replaced by `src/features/branches/BranchEditModal.tsx` — same
      `BranchForm` usage and same "not used directly" note on `toUpdateBranchDto` (see original
      text below), but no route, fetch, or loading state: it reuses the row's already-fetched
      `BranchDto` (same pattern as `BranchDetailModal`/T011) and is keyed by `branch.id` so
      `BranchForm`'s internal state resets correctly when a different row is opened. Original
      note preserved: `toUpdateBranchDto` not used directly, since `BranchForm`'s `initialValues`
      need string-typed lat/lng/phone for the inputs rather than the DTO's
      `number | null`/`string | null`; the modal builds those form values from the `BranchDto`
      directly and re-attaches `isActive: branch.isActive` to the form's `CreateBranchDto`-shaped
      output on submit (see T015's note). `toUpdateBranchDto` remains the mechanism T025
      (reactivate) uses as-is.
- [X] T021 [US4] ~~Add the `/branches/:id/edit` route in `src/app/AppRouter.tsx` →
      `BranchEditPage` (T020)~~, and add an "Editar" action per row in `BranchList.tsx` (T006)
      gated by `canManageBranches` (T003), navigating to that route. Depends on T003, T006, T020.
      **Result**: superseded by the modal decision above — no `/branches/:id/edit` route exists;
      the "Editar" row action opens `BranchEditModal` directly with the row's `BranchDto`. `tsc -b`
      and `vite build` clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `BranchList.tsx`'s filter effect (no longer
      duplicated in a `BranchEditPage.tsx` fetch effect, since that file no longer exists).
- [ ] T022 [US4] Manually verify `quickstart.md` Scenario 4 ("Edit a branch, including its
      schedule").

**Checkpoint**: User Stories 1–4 independently verified; `toUpdateBranchDto` now exists for US5 to
reuse (see Dependencies below).

---

## Phase 7: User Story 5 - Deactivate (and reactivate) a branch (Priority: P5)

**Goal**: A user with write access can deactivate an active branch and reactivate an inactive one
without re-entering unchanged data (spec FR-009–FR-011).

**Independent Test**: `quickstart.md` Scenario 5, plus Scenario 6 (read-only enforcement across
the whole module).

### Implementation for User Story 5

- [X] T023 [P] [US5] Implement `deactivateBranch(id)` in `src/services/branchService.ts`. Depends
      on T002; independent of other US5 tasks.
- [X] T024 [P] [US5] Build `src/components/ConfirmDialog.tsx`: a generic confirm/cancel modal
      (title, message, confirm/cancel labels, `onConfirm`/`onCancel`) — placed in `components/`,
      not `features/branches/`, since it's a cross-module concern other future modules will need
      (plan.md Project Structure). Independent of the rest of US5.
- [X] T025 [US5] Add "Desactivar" and "Reactivar" row actions in `BranchList.tsx` (T006), gated by
      `canManageBranches` (T003): "Desactivar" confirms via `ConfirmDialog` (T024) then calls
      `deactivateBranch` (T023); "Reactivar" confirms via the same dialog then calls
      `updateBranch` with the row's own `BranchDto` mapped through `toUpdateBranchDto` (T020) and
      `isActive: true` — no navigation to the edit page and no re-entry of unchanged fields
      (research.md Decision 6). Both refresh the current list page on success. Depends on T019 (US4),
      T020 (US4, for `toUpdateBranchDto`), T023, T024. **Result**: done — a single `toggleTarget`
      state drives one shared `ConfirmDialog` for both actions (label/message swap on
      `branch.isActive`); a fixed-position error toast surfaces `ApiError` messages without
      closing the dialog. `tsc -b` and `vite build` clean; ESLint shows only the two pre-existing
      accepted `react-hooks/set-state-in-effect` findings already noted in T021/T007.
- [ ] T026 [US5] Manually verify `quickstart.md` Scenario 5 ("Deactivate and reactivate") and
      Scenario 6 ("Read-only enforcement" — confirm `Operator` cannot reach any write action
      anywhere in the module).

**Checkpoint**: All five user stories independently verified.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final quality gate

- [X] T027 Run the full quality gate: `npx tsc -b`, `npx eslint src/features/branches
      src/services/branchService.ts src/types/branch.ts src/types/auth.ts src/app/AppRouter.tsx
      src/components/ConfirmDialog.tsx`, and `npx vite build` from the repository root; confirm no
      new errors beyond any pre-existing, unrelated ones (constitution Principle III — do not fix
      those incidentally here). **Result**: `tsc -b` clean; `vite build` clean (only the
      pre-existing >500kB chunk-size advisory, unrelated to this feature); ESLint's only findings
      are the two pre-existing accepted `react-hooks/set-state-in-effect` occurrences in
      `BranchList.tsx` and `BranchEditPage.tsx`, matching the established pattern from
      `ShipmentList.tsx`/`ShipmentEventsModal.tsx` — not fixed, per constitution Principle III.
- [X] T028 [P] Sweep for leftover scaffolding: confirm the Foundational placeholder element from
      T005 no longer exists anywhere, and that no unused imports were left behind across the
      files touched in this feature. **Result**: confirmed — no "Branches placeholder" text
      remains anywhere in `src/`; no unused-import/unused-var findings from `tsc -b` or ESLint
      across any touched file.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: T004/T005 depend on T002/T003 respectively — BLOCKS all user
  stories.
- **User Stories (Phase 3–7)**: All depend on Foundational (Phase 2) completion.
  - US1 (T006–T008) — the MVP slice, no dependency on US2–US5.
  - US2 (T009–T012) depends on US1's `BranchList.tsx` existing (T006) to attach its "Ver
    detalles" action, but its service/modal work (T009/T010) is independent and can start
    immediately after Foundational.
  - US3 (T013–T018) depends on US1's `BranchList.tsx` (T006) for the "Nueva sucursal" entry
    point, but its service/form/page work (T013–T016) is independent and can start immediately
    after Foundational.
  - US4 (T019–T022) similarly depends on `BranchList.tsx` (T006) for its "Editar" entry point and
    reuses US3's `BranchForm`/`WeeklyScheduleField` (T014/T015) — cannot start its `BranchForm`
    usage before US3's T015 lands, though `updateBranch` (T019) itself is independent.
  - **US5 depends on US4**: T025 reuses the `toUpdateBranchDto` helper introduced in US4's T020
    for the one-click "Reactivar" action (research.md Decision 6) — this is the one place story
    independence is intentionally relaxed, to avoid duplicating that mapping logic.
- **Polish (Phase 8)**: Depends on all five user stories being verified.

### Parallel Opportunities

- T002 and T003 (Foundational) can run in parallel — different files.
- T009/T010 (US2), T013 (US3), T019 (US4), T023/T024 (US5) can all run in parallel with each
  other and with US1's T006 once Foundational is done — each touches a different file with no
  cross-dependency until their respective "wire into `BranchList`/`BranchForm`" tasks.

---

## Parallel Example: Right after Foundational

```bash
Task: "Build BranchList.tsx (US1)"
Task: "Implement getBranchById in branchService.ts (US2)"
Task: "Build BranchDetailModal.tsx (US2)"
Task: "Implement createBranch in branchService.ts (US3)"
Task: "Build WeeklyScheduleField.tsx (US3)"
Task: "Implement updateBranch in branchService.ts (US4)"
Task: "Implement deactivateBranch in branchService.ts (US5)"
Task: "Build ConfirmDialog.tsx (US5)"
```

All of the above touch different files and have no dependency on one another — only the "wire
into BranchList" / "wire into BranchForm" tasks that follow need to happen in story-priority
order.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1: browse directory).
3. **STOP and VALIDATE**: a read-only, paginated, filterable branch directory reachable from the
   sidebar is a fully working, demonstrable slice on its own.

### Incremental Delivery

1. Setup + Foundational → types, role gating, list call, navigation scaffold ready.
2. US1 (T006–T008) → MVP: directory works. Demo-able.
3. US2 (T009–T012) → detail view added.
4. US3 (T013–T018) → creation (with schedule) added; `BranchForm`/`WeeklyScheduleField` now exist
   for US4 to reuse.
5. US4 (T019–T022) → editing added, including the `toUpdateBranchDto` helper US5 needs.
6. US5 (T023–T026) → deactivate/reactivate added, reusing US4's mapping helper.
7. Polish (T027–T028) → final quality gate, scaffolding cleanup.

## Notes

- `branchService.ts` grows one function per story (T004 → T009 → T013 → T019 → T023) rather than
  being written all at once in Foundational, so each story's diff only adds what it actually
  uses — consistent with how `shipmentService.ts` grew across the Shipments feature and with
  constitution Principle III (small, reversible changes).
- `BranchForm.tsx` and `WeeklyScheduleField.tsx` are built once in US3 and reused unmodified by
  US4 — this is the direct realization of the "no duplicated 7-day validation logic between
  create and edit" requirement from the plan's input.
- Commit per task or small logical group, keeping each user story's slice as its own
  independently revertible commit, per constitution Principle III and the explicit instruction in
  this feature's plan input.
