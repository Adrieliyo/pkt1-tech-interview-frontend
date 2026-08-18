---

description: "Task list for Shipment List Pagination Display"
---

# Tasks: Shipment List Pagination Display

**Input**: Design documents from `/specs/001-shipment-pagination-display/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/shipments-endpoint.md, quickstart.md

**Tests**: No automated test suite exists in this repository (confirmed in plan.md's Technical
Context). Verification is manual, via the scenarios in `quickstart.md`, so no automated test
tasks are generated — each user story instead has a manual-verification task that references its
quickstart scenario.

**Organization**: Tasks are grouped by user story (per spec.md priorities P1/P2/P3) to enable
independent verification of each story. Per research.md's audit, FR-001–FR-007 and FR-009 are
already implemented; the only functional gap is **FR-008** (out-of-range page recovery), fixed in
User Story 2 below. Deleting the unused `usePagination` hook is cross-cutting cleanup, not tied to
a single story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/no shared dependency)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Single-project frontend (per plan.md's Project Structure): `src/components/`, `src/hooks/`,
`src/services/`, `src/types/` at repository root. No `tests/` directory exists.

---

## Phase 1: Setup

**Purpose**: Confirm the environment needed to verify this feature is ready

- [ ] T001 Confirm local environment is ready: run `npm install`, set `VITE_API_BASE_URL` in
      `.env` to a running ShipmentTracker backend, and seed it with at least 12 shipments across
      multiple statuses (per `specs/001-shipment-pagination-display/quickstart.md` Prerequisites).
      No source files are changed by this task.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish a clean baseline before making any change

**⚠️ CRITICAL**: Must complete before any user story work begins

- [X] T002 Establish the pre-change quality baseline: run `npx tsc -b`, `npx eslint
      src/components/ShipmentList.tsx src/hooks/usePagination.ts`, and `npx vite build` from the
      repository root; confirm they succeed (or note any pre-existing unrelated errors per
      constitution Principle III, which must NOT be fixed incidentally as part of this feature).
      **Result**: `tsc -b` and `vite build` clean. `eslint` has 1 pre-existing unrelated error
      (`ShipmentList.tsx:112` `react-hooks/set-state-in-effect`, present before this feature) —
      left as-is per Principle III.

**Checkpoint**: Baseline confirmed — user story work can begin.

---

## Phase 3: User Story 1 - Browse shipments across multiple pages (Priority: P1) 🎯 MVP

**Goal**: Confirm operators can navigate forward/backward through all shipments via the
`Pagination` component, with accurate page indicators (FR-001–FR-004).

**Independent Test**: `quickstart.md` Scenario 1 — page through a 12+ shipment seed set and
confirm every shipment is reachable with no duplicates or gaps.

### Implementation for User Story 1

- [ ] T003 [US1] Manually run `quickstart.md` Scenario 1 ("Browse across pages") against the
      running app and backend seeded in T001. Confirm: pagination controls appear with accurate
      "Página X de N"; "Siguiente"/"Anterior" update the visible rows in
      `src/components/ShipmentList.tsx` and disable correctly at the first/last page (behavior
      lives in `src/components/Pagination.tsx`). No code change expected — this is a verification
      task confirming the research.md audit (FR-001–FR-004: Met).

**Checkpoint**: User Story 1 independently verified — this is the shippable MVP slice.

---

## Phase 4: User Story 2 - Pagination stays consistent with active filters (Priority: P2)

**Goal**: Status-filter changes always reset to page 1 with an accurate filtered total
(FR-006), tracking-number search ignores the active filter (FR-007), and — the one real gap
found in research.md — the page number recovers automatically if it becomes invalid for any
other reason (FR-008).

**Independent Test**: `quickstart.md` Scenarios 2, 3, and 5.

### Implementation for User Story 2

- [X] T004 [US2] Fix FR-008 in `loadShipments` in `src/components/ShipmentList.tsx`: after
      `getShipments` resolves, compute `Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE))`;
      if `pageToLoad` is greater than that value and `pageToLoad !== 1`, call `setPage(1)` instead
      of committing `result.items`/`result.totalCount` for the stale page (the effect's existing
      `[statusFilter, page, debouncedSearch]` dependency array will naturally re-fetch page 1).
      Follow the approach recorded in
      `specs/001-shipment-pagination-display/research.md` ("Decision: Close the FR-008 gap...").
- [ ] T005 [P] [US2] Manually run `quickstart.md` Scenario 2 ("Filter resets pagination") to
      confirm FR-006 still holds after T004's change (no regression expected — different code
      path from the new guard).
- [ ] T006 [US2] Manually run `quickstart.md` Scenario 5 ("Out-of-range page recovery") to
      validate the T004 fix: from a page > 1, force the backend's total below that page, reload,
      and confirm the list resets to page 1 instead of showing a broken page. Depends on T004.
- [ ] T007 [P] [US2] Manually run `quickstart.md` Scenario 3 ("Search ignores the active
      filter") to confirm FR-007 (no code change expected — research.md marked it Met).

**Checkpoint**: User Stories 1 AND 2 both independently verified; FR-008 gap closed.

---

## Phase 5: User Story 3 - Pagination reflects the true amount of data (Priority: P3)

**Goal**: Pagination controls are hidden/inert whenever there is only one page or zero results,
and never mislead the operator about how much data exists (FR-002, FR-005).

**Independent Test**: `quickstart.md` Scenarios 4 and 6.

### Implementation for User Story 3

- [ ] T008 [US3] Manually run `quickstart.md` Scenario 4 ("Pagination visibility with small
      result sets") confirming `src/components/Pagination.tsx` renders nothing when
      `totalPages <= 1` for both a single-page filtered result and a zero-result search/filter.
      No code change expected (FR-002: Met).
- [ ] T009 [P] [US3] Manually run `quickstart.md` Scenario 6 ("Navigation responsiveness")
      confirming each page change issues exactly one `GET /api/shipment` request and the table
      updates without a full reload (FR-005: Met, backed by `X-Total-Count`).

**Checkpoint**: All three user stories independently verified.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Close out the two decisions from research.md that aren't scoped to a single story

- [X] T010 [P] Delete `src/hooks/usePagination.ts` (confirmed dead code — no remaining importers
      after `ShipmentList.tsx`'s migration to server-side pagination) per the research.md decision
      "Delete `src/hooks/usePagination.ts`". Verify no other file imports it before removing
      (`grep -r usePagination src`).
- [X] T011 Run the full quality gate after all changes: `npx tsc -b`, `npx eslint
      src/components/ShipmentList.tsx`, and `npx vite build` from the repository root; confirm no
      new errors relative to the T002 baseline. **Result**: `tsc -b` and `vite build` clean; the
      same single pre-existing `eslint` error persists (now at line 122 due to the T004 insertion)
      — no new errors introduced.
- [ ] T012 Update `specs/001-shipment-pagination-display/checklists/requirements.md` if any
      quickstart scenario surfaced a spec inaccuracy; otherwise leave unchanged.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup (T001) — BLOCKS all user stories.
- **User Stories (Phase 3–5)**: All depend on Foundational (T002) completion.
  - US1 (T003) has no dependency on US2/US3 — can be verified first as the MVP slice.
  - US2 (T004–T007) is independent of US1/US3, but T006 depends on T004 within the phase.
  - US3 (T008–T009) is independent of US1/US2.
- **Polish (Phase 6)**: Depends on all three user stories being verified (T003, T004–T007,
  T008–T009) so the final quality gate (T011) reflects the completed change.

### Within Each User Story

- US2: T004 (implementation) before T006 (verifies the fix). T005 and T007 verify
  already-working behavior and do not depend on T004.

### Parallel Opportunities

- T005 and T007 can run in parallel with T004 (different concern, no shared file being edited
  mid-change) and with each other.
- T009 can run in parallel with T008.
- T010 (hook deletion) can run in parallel with any user-story verification task, since it
  touches a different, unrelated file (`src/hooks/usePagination.ts`).

---

## Parallel Example: User Story 2

```bash
# T004 (implementation) can proceed while these run independently:
Task: "Manually run quickstart.md Scenario 2 (filter resets pagination)"
Task: "Manually run quickstart.md Scenario 3 (search ignores active filter)"

# Only after T004 lands:
Task: "Manually run quickstart.md Scenario 5 (out-of-range page recovery)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (T001) and Phase 2 (T002).
2. Complete Phase 3 (T003) — confirms the core paging experience already works.
3. **STOP and VALIDATE**: User Story 1 is a fully working, demonstrable slice on its own.

### Incremental Delivery

1. Setup + Foundational → environment and baseline ready.
2. US1 (T003) → MVP: browsing works and is confirmed. Demo-able.
3. US2 (T004–T007) → the one real code change (FR-008 fix) lands here; filter/search
   consistency confirmed.
4. US3 (T008–T009) → visibility correctness confirmed; no code change.
5. Polish (T010–T012) → remove dead code, final quality gate, close out documentation.

## Notes

- Only **T004** and **T010** touch source files. Every other user-story task is a manual
  verification step against `quickstart.md`, reflecting that FR-001–FR-007 and FR-009 were
  already implemented in prior sessions (see research.md's audit table) — this feature's real
  scope is the FR-008 fix plus cleanup.
- Commit after T004 and after T010 separately (per constitution Principle III: small, reversible,
  independently revertible changes) rather than bundling the fix and the deletion into one commit.
