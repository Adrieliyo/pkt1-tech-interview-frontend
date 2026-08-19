# Implementation Plan: Employee Management Module

**Branch**: `004-employees-module` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-employees-module/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a full Employees module under `src/features/employees/`, extending the existing (partial)
`types/employee.ts` and `services/employeeService.ts` rather than replacing them, and reusing the
exact modal-based UI pattern just finished for Branches (list with filters + dropdown row actions,
`ConfirmDialog` for deactivate/reactivate, create/edit as modals rather than routed pages — a
decision the user made explicitly for Branches and that carries over here for consistency, since
no reason to deviate was found). The one structurally new piece is that this module has no
active/inactive toggle on its list, because `GET /api/employees` unconditionally filters to active
records only — verified directly against `EmployeeService.cs`, not assumed. Access is fully
restricted to `BranchManager`/`SuperAdmin` for every action including read; `Operator` gets none —
re-verified against `EmployeeController.cs`'s class-level `[Authorize(Roles = Roles.BranchManager)]`
at plan time.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2, targeting ES modules via Vite 8.1

**Primary Dependencies**: React 19, React Router 7, Tailwind CSS 4, native `fetch`, the project's
own reusable components (`Select`, `Pagination`, `ConfirmDialog`, `RequiredMark`) and shadcn/ui
primitives already installed (`Button`, `DropdownMenu`). **No new dependency is introduced by this
feature.**

**Storage**: N/A — the backend is the system of record; the frontend holds no persistent employee
state beyond in-memory component/list state, same as Shipments/Branches.

**Testing**: No automated test suite exists in this repository. Verification is manual:
`tsc -b`/`tsc --noEmit`, `eslint` on touched files, and `vite build` as quality gates, plus the
scenarios in `quickstart.md` run against the real backend.

**Target Platform**: Modern desktop web browsers, served by Vite dev server / static build

**Project Type**: Single-page web application (frontend only), consuming the external
ShipmentTracker REST API

**Performance Goals**: List lookup in under 30 seconds for any directory size (spec SC-001) — no
new formal latency target beyond what pagination already provides for Shipments/Branches

**Constraints**:
- Must not modify the backend.
- No dependency beyond what's already installed — reuse `Select`/`Pagination`/`ConfirmDialog`/
  `RequiredMark`/`DropdownMenu` before considering anything new (Constitution Principle II).
- Work lands as independently revertible slices matching the spec's five user stories (list,
  detail, create, edit, deactivate), not one combined change (Principle III).
- All backend calls go through `services/employeeService.ts` — no component in
  `features/employees/` calls `fetch` directly (Principle I, explicit user instruction).
- `types/employee.ts` and `services/employeeService.ts` already exist (created for the driver
  picker in `RegisterEventModal`) and MUST be extended, not duplicated or replaced.

**Scale/Scope**: One role has any access to this module at all (`BranchManager` full access;
`SuperAdmin` inherits it via the existing bypass) — `Operator` has none, unlike Branches where it
had read access. One entity (`Employee`), no child collections. One new route (`/employees`); no
`/employees/new` or `/employees/:id/edit` routes, since create/edit are modals per the Branches
precedent.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | New code follows the `features/<module>/` layering already used for `shipments`/`branches`; `employeeService.ts` remains the only `fetch` caller for this domain; shared logic (role/label mapping) lives in `types/employee.ts`, not inline in components | PASS |
| II. Minimal & Justified Dependencies | Zero new dependencies — reuses `Select`/`Pagination`/`ConfirmDialog`/`RequiredMark`/`DropdownMenu`/`Button`, all already installed | PASS |
| III. Small, Reversible Changes | Tasks split per user story (list → detail → create → edit → deactivate), matching the Branches feature's slicing | PASS |
| IV. Environment-Driven Configuration | No new configuration surface; employee endpoints live under the same `VITE_API_BASE_URL` root already used by every other service | PASS |
| V. Reusable, Type-Safe UI Components | `EmployeeForm` is a standalone, typed component shared by create/edit (same split as `BranchForm`); no new one-off UI logic | PASS |

No violations identified — Complexity Tracking is intentionally omitted.

**Post-Phase 1 re-check**: `data-model.md`, `contracts/`, and `quickstart.md` introduce no new
entity beyond `Employee` (already in the spec), no new dependency, and no new configuration. Gate
result unchanged: PASS on all five principles.

## Project Structure

### Documentation (this feature)

```text
specs/004-employees-module/
├── plan.md                      # This file (/speckit-plan command output)
├── research.md                  # Phase 0 output (/speckit-plan command)
├── data-model.md                # Phase 1 output (/speckit-plan command)
├── quickstart.md                # Phase 1 output (/speckit-plan command)
├── contracts/                   # Phase 1 output (/speckit-plan command)
│   └── employees-endpoint.md
└── tasks.md                     # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── AppRouter.tsx                     # MODIFIED — add a single /employees route (no
│                                          #   /employees/new or /employees/:id/edit — modals only)
├── features/
│   └── employees/                        # NEW
│       ├── EmployeeList.tsx              # list page: branch + role filters (no active/inactive
│                                          #   filter — the backend doesn't support it), table,
│                                          #   per-row actions menu, "Nuevo empleado" button
│                                          #   (visual pattern from BranchList)
│       ├── EmployeeDetailModal.tsx       # read-only detail view, reuses the row's already-
│                                          #   fetched EmployeeDto (no extra fetch — BranchDetailModal
│                                          #   pattern)
│       ├── EmployeeForm.tsx              # shared field set (name/email/phone/branch/role/
│                                          #   employeeNumber/hireDate) used by both create and
│                                          #   edit; RequiredMark on required fields; branch
│                                          #   selector populated via branchService.getBranches
│                                          #   (onlyActive: true)
│       ├── EmployeeCreateModal.tsx       # modal wrapping EmployeeForm in "create" mode
│       └── EmployeeEditModal.tsx         # modal wrapping EmployeeForm in "edit" mode, pre-filled
│                                          #   from the row's EmployeeDto (no extra fetch)
├── services/
│   └── employeeService.ts                # MODIFIED (extended, not replaced) — adds getEmployees/
│                                          #   getEmployeeById/createEmployee/updateEmployee/
│                                          #   deactivateEmployee alongside the existing getDrivers
└── types/
    ├── auth.ts                           # MODIFIED — activate the "employees" entry's href in
    │                                      #   SIDEBAR_MODULES; add it to SIDEBAR_MODULES_BY_ROLE
    │                                      #   only for BranchManager/SuperAdmin (Operator gets
    │                                      #   nothing, unlike the Branches sidebar entry)
    └── employee.ts                       # MODIFIED (extended, not replaced) — adds
                                           #   EMPLOYEE_ROLE_LABEL, EMPLOYEE_ROLE_OPTIONS,
                                           #   CreateEmployeeDto, UpdateEmployeeDto,
                                           #   toUpdateEmployeeDto(employee), alongside the
                                           #   existing EmployeeDto/EmployeeRole
```

**Structure Decision**: Follows the exact module layout already in place for `branches` — a
`features/employees/` folder for everything specific to this module, extending the existing
(shared, flat) `types/employee.ts` and `services/employeeService.ts` rather than introducing
parallel files. No new top-level folders, and — per research.md Decision 4 — no `ConfirmDialog`
duplication, since it already exists in `components/` from the Branches work.

## Decisions carried from the feature description (confirmed, not re-litigated)

- **Permission gating**: `canViewEmployees(role)` (already in `types/auth.ts`) is reused as the
  single gate for the entire module — see research.md Decision 2 for the full rationale.
- **Modals over routes**: create/edit/detail are modals, not `/employees/new` or
  `/employees/:id/edit` routes — carrying forward the explicit decision already made for Branches
  in this same project, not re-derived from first principles here.
- **No active/inactive filter**: `EmployeeList.tsx` has no such control, because
  `GET /api/employees` doesn't support it — see research.md Decision 1.
