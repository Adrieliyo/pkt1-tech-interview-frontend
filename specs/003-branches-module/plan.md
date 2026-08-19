# Implementation Plan: Branch Management Module

**Branch**: `003-branches-module` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-branches-module/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a full Branches module under `src/features/branches/` mirroring the architecture already
established for Shipments: a typed service layer over the real `/api/branches` endpoints, a
paginated list page with type/status filters (visually modeled on `ShipmentList`), a read-only
detail view, and a shared create/edit form built around a reusable seven-day weekly-schedule
field — since the backend has no separate schedule endpoint, creating and editing a branch always
submit its complete schedule together. Write actions (create, edit, deactivate, reactivate) are
restricted to `BranchManager`/`SuperAdmin`; `Operator` gets read-only access — both re-verified
against `BranchController.cs` at plan time, not assumed.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2, targeting ES modules via Vite 8.1

**Primary Dependencies**: React 19, React Router 7, Tailwind CSS 4, native `fetch`, shadcn/ui
primitives already installed (`Card`, `Input`, `Label`, `Button`, `Select`... — see Decision 4 in
research.md for the exact reused set). **No new dependency is introduced by this feature.**

**Storage**: N/A — the backend is the system of record; the frontend holds no persistent branch
state beyond in-memory component/list state, same as Shipments.

**Testing**: No automated test suite exists in this repository. Verification is manual:
`tsc -b`/`tsc --noEmit`, `eslint`, `vite build` as quality gates, plus the scenarios in
`quickstart.md` run against the real backend.

**Target Platform**: Modern desktop web browsers, served by Vite dev server / static build

**Project Type**: Single-page web application (frontend only), consuming the external
ShipmentTracker REST API

**Performance Goals**: List lookup in under 30 seconds for any directory size (spec SC-001) — no
new formal latency target beyond what pagination already provides for Shipments

**Constraints**:
- Must not modify the backend.
- No dependency beyond what's already installed — reuse existing shadcn primitives and the
  `Pagination`/`Select` components before considering anything new (Constitution Principle II).
- Work lands as independently revertible slices matching the spec's five user stories (list,
  detail, create, edit, deactivate/reactivate), not one combined change (Principle III).
- All backend calls go through `services/branchService.ts` — no component in `features/branches/`
  calls `fetch` directly (Principle I, explicit user instruction).

**Scale/Scope**: Two roles interact with this module (`BranchManager` full access, `Operator`
read-only; `SuperAdmin` inherits `BranchManager` access); one entity (`Branch`) with a fixed
7-item child collection (`WeeklyScheduleEntry`); 3 new routes (`/branches`, `/branches/new`,
`/branches/:id/edit`).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | New code follows the `features/<module>/` layering already introduced for `shipments`/`auth`/`home` (this predates the constitution's still-`components/`-only wording — see note below); `branchService.ts` is the only `fetch` caller; shared logic (schedule validation) lives in `types/branch.ts`, not inline in components | PASS |
| II. Minimal & Justified Dependencies | Zero new dependencies — reuses `Card`/`Input`/`Label`/`Button`/`Select`(project's own)/`DropdownMenu`/`Pagination`, same set already installed for Shipments/Auth | PASS |
| III. Small, Reversible Changes | Tasks will be split per user story (list → detail → create → edit → deactivate/reactivate), matching how the auth-app-shell feature was sliced | PASS |
| IV. Environment-Driven Configuration | No new configuration surface; branch endpoints live under the same `VITE_API_BASE_URL` root already used by every other service | PASS |
| V. Reusable, Type-Safe UI Components | `WeeklyScheduleField` and `ConfirmDialog` are built as standalone, typed components (the latter in `components/`, since confirmation dialogs are a cross-module concern other future modules will need — matches the user's own reusable-vs-module-specific split request) | PASS |

**Note on Principle I wording**: the constitution's text still says "`components/` for
presentational and feature UI" without mentioning `features/`, because it predates the
module-based restructuring done between features 002 and 003 (which itself was modeled on a
sibling project's layout at the user's request). This plan follows the *actual* current
architecture (`features/<module>/` for module-specific UI, `components/` for cross-module
reusable UI) rather than the constitution's literal wording, since that restructuring is the
established, working convention. Recommend a follow-up `/speckit-constitution` amendment to bring
Principle I's text in line with practice — out of scope for this plan itself.

No other violations identified — Complexity Tracking is intentionally omitted.

**Post-Phase 1 re-check**: `data-model.md`, `contracts/`, and `quickstart.md` introduce no new
entity beyond `Branch`/`WeeklyScheduleEntry` (both already in the spec), no new dependency, and no
new configuration. Gate result unchanged: PASS on all five principles.

## Project Structure

### Documentation (this feature)

```text
specs/003-branches-module/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md         # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── branches-endpoint.md
└── tasks.md              # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── AppRouter.tsx                    # MODIFIED — add /branches, /branches/new,
│                                         #   /branches/:id/edit routes
├── components/
│   └── ConfirmDialog.tsx                # NEW — generic confirm/cancel modal, reusable by any
│                                         #   future module needing a destructive-ish confirmation
│                                         #   (deactivate here; likely reused by Customers/
│                                         #   Employees/Vehicles later)
├── features/
│   └── branches/                        # NEW
│       ├── BranchList.tsx               # list page: type + active/inactive filters, table,
│       │                                #   per-row actions menu (visual pattern from
│       │                                #   ShipmentList: title block, filter row, Pagination)
│       ├── BranchDetailModal.tsx        # read-only detail view (data + full weekly schedule),
│       │                                #   modeled on ShipmentEventsModal
│       ├── BranchForm.tsx               # shared field set (name/type/address/.../schedule),
│       │                                #   used by both create and edit — no duplicated
│       │                                #   validation logic between the two flows
│       ├── BranchCreatePage.tsx         # route /branches/new, wraps BranchForm in "create" mode
│       ├── BranchEditPage.tsx           # route /branches/:id/edit, fetches the branch, wraps
│       │                                #   BranchForm in "edit" mode (pre-filled)
│       └── WeeklyScheduleField.tsx      # 7 fixed rows (Mon–Sun), closed-toggle per row,
│                                        #   open/close time inputs, inline validation errors
├── services/
│   └── branchService.ts                 # NEW — getBranches/getBranchById/createBranch/
│                                         #   updateBranch/deactivateBranch (credentials:
│                                         #   'include', throwIfNotOk from apiClient.ts)
└── types/
    ├── auth.ts                          # MODIFIED — add canManageBranches(role),
    │                                     #   canViewBranches(role); activate the "branches"
    │                                     #   entry's href in SIDEBAR_MODULES
    └── branch.ts                        # NEW — BranchDto/CreateBranchDto/UpdateBranchDto/
                                          #   ScheduleEntryDto/ScheduleEntryInputDto/BranchType/
                                          #   ScheduleDay + Spanish labels + client-side schedule
                                          #   validation mirroring the backend's rules
```

**Structure Decision**: Follows the exact module layout already in place for `shipments` — a
`features/branches/` folder for everything specific to this module, a new `types/branch.ts` and
`services/branchService.ts` at the existing shared (flat) layers, and one genuinely cross-module
component (`ConfirmDialog`) promoted to `components/`. No new top-level folders.
