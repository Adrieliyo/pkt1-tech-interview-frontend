# Phase 0 Research: Vehicle Fleet Management Module

No external technology research was needed — the stack is fixed by the constitution
(Principle II) and no new dependency is introduced. This phase instead confirms backend facts
directly against the real controller/service and records the concrete decisions needed before
implementation.

## Decision 1 — `GET /api/vehicles` has no `onlyActive` parameter; fix it as part of this feature

**Finding** (re-checked at plan time, not assumed from the spec text): `VehicleService.GetVehiclesAsync`
builds its filter unconditionally as `x.IsActive` (true) — combined with `x.BranchId` when a
branch filter is supplied — with no way to request inactive records. `VehicleController.GetVehicles`
has no `onlyActive` query parameter to pass through, either. This is exactly the gap Employees had
before its own fix (`specs/004-employees-module`), confirmed by direct comparison of both
`GetEmployeesAsync`/`GetVehiclesAsync` method bodies.

**Decision**: Apply the identical fix already proven for Employees, as its own task before any
frontend list work:
- `IVehicleService.GetVehiclesAsync`: add `bool onlyActive = true` as the first parameter.
- `VehicleService.GetVehiclesAsync`: change the filter to `x.IsActive == onlyActive` (both the
  branch-filtered and unfiltered branches of the conditional).
- `VehicleController.GetVehicles`: add `[FromQuery] bool onlyActive = true`, passed through to the
  service call.

No entity/schema change — `Vehicle.IsActive` already exists and is already the field being
filtered on; only the filter's shape changes from a hardcoded `true` to a parameter.

- **Alternatives considered**: Shipping the frontend without a working inactive filter and
  retrofitting the backend later, as happened with Employees — rejected. The spec's Assumption
  section explicitly requires a working toggle in the MVP slice itself, and the fix is a known,
  three-file, mechanical change already validated once; there's no reason to repeat the two-step
  process when the shape of the fix is already proven.

## Decision 2 — Role gate re-verified against `VehicleController.cs`; `Operator` has zero access

**Finding** (re-checked at plan time): `VehicleController` carries a single class-level
`[Authorize(Roles = Roles.BranchManager)]` — identical in structure to `EmployeeController`, with
no per-action override. Every action (create, list, detail, update, deactivate) requires the same
role:

| Action | Route | Roles |
|---|---|---|
| Create | `POST /api/vehicles` | `BranchManager` |
| List | `GET /api/vehicles` | `BranchManager` |
| Detail | `GET /api/vehicles/{id}` | `BranchManager` |
| Update (incl. reactivate) | `PUT /api/vehicles/{id}` | `BranchManager` |
| Deactivate | `DELETE /api/vehicles/{id}` | `BranchManager` |

`Operator` is not listed anywhere in this controller — confirmed, not assumed. `SuperAdmin` gets
the same access as `BranchManager` via the existing `SuperAdminAuthorizationHandler` bypass, the
same verified mechanism already relied on for Shipments/Branches/Employees.

## Decision 3 — Single `canViewVehicles(role)`; no separate `canManageVehicles`

**Finding**: Decision 2 confirms read and write share the *exact same* role set for this
controller (`BranchManager`/`SuperAdmin` only) — there is no read/write split the way Branches has
one (`Operator` reads, doesn't write). This is structurally identical to the situation Employees
was in, where `research.md Decision 2` (specs/004-employees-module) reached the same conclusion
for the same reason.

**Decision**: Add a single `canViewVehicles(role)` to `types/auth.ts`, gating every capability of
this module — list, detail, create, edit, deactivate/reactivate. No `canManageVehicles`.

- **Alternatives considered**: A separate `canManageVehicles(role)` purely for naming symmetry
  with `canViewBranches`/`canManageBranches` — rejected for the same reason as Employees: a
  same-bodied second function would exist only to look consistent, not because it encodes a real,
  independently-verified authorization rule. If the backend ever splits Vehicle read/write
  permissions, add `canManageVehicles` at that point.

## Decision 4 — Reused vs. new UI primitives

**Finding**: Every primitive needed already exists in this project — `Select` (project's own),
`Pagination`, `ConfirmDialog` (`components/ConfirmDialog.tsx`), `RequiredMark`
(`components/RequiredMark.tsx`), `Button`, `DropdownMenu`/`DropdownMenuContent`/
`DropdownMenuItem`/`DropdownMenuTrigger`.

**Decision**: Build `VehicleList`/`VehicleDetailModal`/`VehicleForm` as plain composed Tailwind
markup reusing those primitives, exactly mirroring `EmployeeList`/`EmployeeDetailModal`/
`EmployeeForm`. No new UI kit component, no CLI install.

## Decision 5 — Modals over routed pages for create/edit/detail (reaffirmed, not re-derived)

**Finding**: Both prior modules converged on the same end state — Branches started as routed pages
and was converted to modals after the fact per explicit user request; Employees was built as
modals from the start, since the form was smaller than Branches' and the modal preference was
already established. `VehicleForm` (7 fields: plate, type, brand, model, year, max load capacity,
branch) is comparable in size to `EmployeeForm` and smaller than `BranchForm` (which also carries
the 7-day schedule sub-form).

**Decision**: Build create, edit, and detail as modals from the start (`VehicleCreateModal`,
`VehicleEditModal`, `VehicleDetailModal`) — no `/vehicles/new` or `/vehicles/:id/edit` routes.

## Decision 6 — Reactivation as a one-click list action, using a real reload (not a local patch)

**Finding**: `GET /api/vehicles` returns each vehicle's full `VehicleDto` per row. Because Decision
1 puts a working `onlyActive` filter in place from the start (unlike Employees, which briefly
lacked one), there is no risk of a post-deactivate reload making the "Reactivar" action
unreachable — the deactivated vehicle simply moves to the "inactive" view on the next load, exactly
like Branches.

**Decision**: Add a "Desactivar"/"Reactivar" row action using the same `toggleTarget` +
`ConfirmDialog` pattern as `BranchList.tsx`, calling `updateVehicle(id, toUpdateVehicleDto({
...vehicle, isActive: true }))` for reactivation, and reloading the list from the server
(respecting the current branch/active filters) after either action — the straightforward
`BranchList` pattern, with none of the temporary local-state workaround Employees needed before
it had its own `onlyActive` support.

- **Alternatives considered**: The Employees-style local optimistic update (flip `isActive` in
  memory instead of reloading) — rejected as unnecessary complexity here, since Decision 1 removes
  the reason that workaround existed in the first place.

## Decision 7 — Default page size

**Finding**: `VehicleController.GetVehicles`'s default is `pageSize = 5` (same convention as
Shipments/Branches/Employees).

**Decision**: `vehicleService.ts` exports `DEFAULT_PAGE_SIZE = 5`, matching the backend default —
consistent with the standard already established for the other three services.
