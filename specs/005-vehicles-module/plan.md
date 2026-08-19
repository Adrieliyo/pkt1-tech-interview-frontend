# Implementation Plan: Vehicle Fleet Management Module

**Branch**: `005-vehicles-module` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-vehicles-module/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a full Vehicles module under `src/features/vehicles/`, entirely new on the frontend (no
partial `types/vehicle.ts` or `vehicleService.ts` exist yet, unlike Employees), reusing the
modal-based UI pattern consolidated across Branches and Employees (list with filters + dropdown
row actions, `ConfirmDialog` for deactivate/reactivate, create/edit as modals — no routed pages).
The one piece of real backend work in this feature: `GET /api/vehicles` currently has no
`onlyActive` parameter and unconditionally returns only active vehicles — confirmed directly
against `VehicleService.cs` at plan time, the same gap Employees had before its own fix. Unlike
Employees, this plan builds the fix in from the start rather than retrofitting it, since the spec
requires a working active/inactive filter in the MVP slice itself. Access is fully restricted to
`BranchManager`/`SuperAdmin` for every action including read; `Operator` gets none — matching
Employees, not Branches.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2 (frontend); C# / .NET 8 for the one backend
change (Services layer only — no new endpoint, no new DTO field)

**Primary Dependencies**: React 19, React Router 7, Tailwind CSS 4, native `fetch`, the project's
own reusable components (`Select`, `Pagination`, `ConfirmDialog`, `RequiredMark`) and shadcn/ui
primitives already installed (`Button`, `DropdownMenu`). **No new dependency is introduced by this
feature**, frontend or backend.

**Storage**: N/A on the frontend — the backend is the system of record. On the backend, no schema
change: `Vehicle.IsActive` already exists (used unconditionally today); the fix only changes how
the existing column is queried, not what's stored.

**Testing**: No automated test suite exists in this repository. Verification is manual:
`tsc -b`/`tsc --noEmit`, `eslint` on touched frontend files, `vite build`, and `dotnet build` for
the backend change, as quality gates — plus the scenarios in `quickstart.md` run against the real
backend.

**Target Platform**: Modern desktop web browsers (frontend), ASP.NET Core Web API (backend change)

**Project Type**: Single-page web application (frontend) consuming an external REST API, plus one
small, scoped change to that API's own backend repository (`C:\Users\Angel\Documents\ShipmentTracker`)

**Performance Goals**: List lookup in under 30 seconds for any directory size (spec SC-001) — no
new formal latency target beyond what pagination already provides for Shipments/Branches/Employees

**Constraints**:
- Must not modify the backend beyond the one scoped `onlyActive` addition to `GET /api/vehicles`
  — no unrelated Vehicles backend changes bundled into this feature.
- No dependency beyond what's already installed — reuse `Select`/`Pagination`/`ConfirmDialog`/
  `RequiredMark`/`DropdownMenu` before considering anything new (Constitution Principle II).
- Work lands as independently revertible slices matching the spec's five user stories (list,
  detail, create, edit, deactivate/reactivate), not one combined change (Principle III). The
  backend `onlyActive` fix is its own task, landing before the frontend filter that depends on it
  — mirroring exactly how the Branches → Employees fix was later applied, except done up front
  here instead of as a follow-up request.
- All backend calls go through a new `services/vehicleService.ts` — no component in
  `features/vehicles/` calls `fetch` directly (Principle I).

**Scale/Scope**: One role has any access to this module at all (`BranchManager` full access;
`SuperAdmin` inherits it via the existing bypass) — `Operator` has none. One entity (`Vehicle`), no
child collections, no relationship to Employees (spec Assumption: no vehicle-to-driver link
exists). One new route (`/vehicles`); no `/vehicles/new` or `/vehicles/:id/edit` routes, since
create/edit are modals per the Branches/Employees precedent. One backend method signature change
(`GetVehiclesAsync`) across its interface, implementation, and controller action.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | New frontend code follows the `features/<module>/` layering already used for `branches`/`employees`; `vehicleService.ts` is the only `fetch` caller for this domain. The backend change stays inside the existing `IVehicleService`/`VehicleService`/`VehicleController` layering — no new layer, no new pattern | PASS |
| II. Minimal & Justified Dependencies | Zero new dependencies, frontend or backend — reuses `Select`/`Pagination`/`ConfirmDialog`/`RequiredMark`/`DropdownMenu` (frontend) and existing FluentValidation/EF Core infrastructure (backend, unchanged) | PASS |
| III. Small, Reversible Changes | Frontend tasks split per user story (list → detail → create → edit → deactivate/reactivate); the backend `onlyActive` change is isolated to one task, touching exactly the three files the Employees precedent touched, no more | PASS |
| IV. Environment-Driven Configuration | No new configuration surface on either side; vehicle endpoints live under the same `VITE_API_BASE_URL` root already used by every other service | PASS |
| V. Reusable, Type-Safe UI Components | `VehicleForm` is a standalone, typed component shared by create/edit (same split as `BranchForm`/`EmployeeForm`); no new one-off UI logic | PASS |

No violations identified — Complexity Tracking is intentionally omitted.

**Post-Phase 1 re-check**: `data-model.md`, `contracts/`, and `quickstart.md` introduce no new
entity beyond `Vehicle` (already in the spec), no new dependency, and no new configuration beyond
the one query-parameter addition already scoped above. Gate result unchanged: PASS on all five
principles.

## Project Structure

### Documentation (this feature)

```text
specs/005-vehicles-module/
├── plan.md                      # This file (/speckit-plan command output)
├── research.md                  # Phase 0 output (/speckit-plan command)
├── data-model.md                # Phase 1 output (/speckit-plan command)
├── quickstart.md                # Phase 1 output (/speckit-plan command)
├── contracts/                   # Phase 1 output (/speckit-plan command)
│   └── vehicles-endpoint.md
└── tasks.md                     # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code

```text
# Backend (C:\Users\Angel\Documents\ShipmentTracker) — one scoped change
ShipmentTracker.Core/
└── Interfaces/Services/
    └── IVehicleService.cs                # MODIFIED — GetVehiclesAsync gains `onlyActive = true`
ShipmentTracker.Services/
└── VehicleService.cs                     # MODIFIED — filter expression uses
                                           #   x.IsActive == onlyActive instead of x.IsActive
ShipmentTracker.Web/Controllers/
└── VehicleController.cs                  # MODIFIED — GetVehicles gains `[FromQuery] bool
                                           #   onlyActive = true`, passed through

# Frontend (this repository) — entirely new module
src/
├── app/
│   └── AppRouter.tsx                     # MODIFIED — add a single /vehicles route
├── features/
│   └── vehicles/                         # NEW
│       ├── VehicleList.tsx               # list page: branch + active/inactive filters, table,
│                                          #   per-row actions menu, "Nuevo vehículo" button
│                                          #   (visual pattern from BranchList/EmployeeList)
│       ├── VehicleDetailModal.tsx        # read-only detail view, reuses the row's already-
│                                          #   fetched VehicleDto (no extra fetch)
│       ├── VehicleForm.tsx               # shared field set (plate/type/brand/model/year/
│                                          #   maxWeightKg/branch) used by both create and edit;
│                                          #   RequiredMark on required fields; branch selector
│                                          #   populated via branchService.getBranches
│                                          #   (onlyActive: true)
│       ├── VehicleCreateModal.tsx        # modal wrapping VehicleForm in "create" mode
│       └── VehicleEditModal.tsx          # modal wrapping VehicleForm in "edit" mode, pre-filled
│                                          #   from the row's VehicleDto (no extra fetch)
├── services/
│   └── vehicleService.ts                 # NEW — getVehicles/getVehicleById/createVehicle/
│                                          #   updateVehicle/deactivateVehicle (credentials:
│                                          #   'include', throwIfNotOk from apiClient.ts)
└── types/
    ├── auth.ts                           # MODIFIED — activate the "vehicles" entry's href in
    │                                      #   SIDEBAR_MODULES; add it to
    │                                      #   SIDEBAR_MODULES_BY_ROLE.BranchManager (SuperAdmin
    │                                      #   already has it); add canViewVehicles(role)
    └── vehicle.ts                        # NEW — VehicleType, VEHICLE_TYPE_LABEL,
                                           #   VEHICLE_TYPE_OPTIONS, VehicleDto, CreateVehicleDto,
                                           #   UpdateVehicleDto, toUpdateVehicleDto(vehicle)
```

**Structure Decision**: Follows the exact module layout already in place for `branches` and
`employees` — a `features/vehicles/` folder for everything specific to this module, a new (not
extended — this module has no prior partial frontend footprint) `types/vehicle.ts` and
`services/vehicleService.ts` at the existing shared (flat) layers. No new top-level folders. The
sidebar's domain grouping (`components/layout/Sidebar.tsx`, `OPERATIONS_MODULE_IDS`) already
includes `"vehicles"` from the recent regrouping work — no changes needed there beyond confirming
it renders correctly once the module's `href` is activated.

## Decisions carried from the feature description (confirmed, not re-litigated)

- **Modals over routes**: create/edit/detail are modals from the start, not `/vehicles/new` or
  `/vehicles/:id/edit` routes — same reasoning as Employees (research.md Decision 5 in
  specs/004-employees-module), reapplied here directly without the intermediate routed-page phase
  Branches went through.
- **Backend `onlyActive` fix is in-scope, not deferred**: unlike Employees, where this gap was
  discovered and fixed after the module shipped, this plan schedules the backend task before the
  frontend list task that depends on it — see research.md Decision 1.
