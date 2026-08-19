# Phase 1 Data Model: Vehicle Fleet Management Module

## New types (`src/types/vehicle.ts`)

### VehicleType (string literal union, mirrors backend `VehicleType` enum — string-serialized)

```ts
type VehicleType = "Motorcycle" | "Van" | "Truck";
```

`VEHICLE_TYPE_LABEL: Record<VehicleType, string>` — Spanish display labels (e.g. "Motocicleta",
"Camioneta", "Camión"), same pattern as `EMPLOYEE_ROLE_LABEL`/`BRANCH_TYPE_LABEL`.
`VEHICLE_TYPE_OPTIONS: Array<{ value: VehicleType; label: string }>`, same shape as
`EMPLOYEE_ROLE_OPTIONS`.

### VehicleDto (mirrors backend `VehicleDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | |
| `branchId` | `number` | |
| `plate` | `string` | Unique across all vehicles, active or inactive |
| `type` | `VehicleType` | |
| `brand` | `string` | |
| `model` | `string` | |
| `year` | `number` | Manufacturing year, integer |
| `maxWeightKg` | `number` | Max load capacity in kg — backend `decimal`, arrives as a JSON number |
| `isActive` | `boolean` | |
| `createdAt` | `string` | ISO date |

No `updatedAt` and no derived field analogous to `EmployeeDto.hasAccount` — `VehicleDto` is
simpler than `EmployeeDto`; do not invent fields the backend doesn't expose.

### CreateVehicleDto (mirrors backend `CreateVehicleDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `branchId` | `number` | Must reference an existing, active branch (server-validated) |
| `plate` | `string` | Required, non-empty |
| `type` | `VehicleType \| null` | Nullable to mirror backend's "omitted vs explicit" distinction; UI always sets it before submit |
| `brand` | `string` | Required, non-empty |
| `model` | `string` | Required, non-empty |
| `year` | `number` | Required; must not be a future year |
| `maxWeightKg` | `number` | Required; must be positive |

### UpdateVehicleDto (mirrors backend `UpdateVehicleDto.cs`)

Same fields as `CreateVehicleDto`, plus `isActive: boolean` (absent from `CreateVehicleDto` — a
new vehicle is always created active). This is the **full-replacement** shape sent on every
`PUT /api/vehicles/{id}`, including reactivation (`isActive: true`).

### toUpdateVehicleDto (helper, mirrors `toUpdateBranchDto`/`toUpdateEmployeeDto`)

```ts
function toUpdateVehicleDto(vehicle: VehicleDto): UpdateVehicleDto {
  const { id, createdAt, ...rest } = vehicle;
  return rest; // { branchId, plate, type, brand, model, year, maxWeightKg, isActive }
}
```

Used by both `VehicleEditModal` (pre-filling the form) and the one-click reactivate row action
(research.md Decision 6) — a single place performing the `VehicleDto` → `UpdateVehicleDto` shape
conversion, same rationale as the Branches/Employees equivalents.

## UI state model

### `VehicleList` (page)

| State | Type | Purpose |
|---|---|---|
| `vehicles` | `VehicleDto[]` | Current page's rows |
| `page` / `totalCount` | `number` | Drives `Pagination`, same pattern as `EmployeeList` |
| `branchFilter` | `number \| "all"` | Branch filter, populated from `branchService.getBranches()` |
| `activeFilter` | `"active" \| "inactive"` | Status filter (default `"active"`) — present from the first implementation, unlike Employees |
| `detailVehicle` | `VehicleDto \| null` | Vehicle currently shown in `VehicleDetailModal` |
| `editVehicle` | `VehicleDto \| null` | Vehicle currently shown in `VehicleEditModal` |
| `isCreateModalOpen` | `boolean` | Drives `VehicleCreateModal` |
| `toggleTarget` | `VehicleDto \| null` | Drives the shared `ConfirmDialog` for deactivate/reactivate |

### `VehicleForm` (shared by create/edit)

| State | Type | Purpose |
|---|---|---|
| Base fields | `string`/`number \| null` per field | One controlled input per `CreateVehicleDto`/`UpdateVehicleDto` field |
| `branches` | `BranchDto[]` | Passed in as a prop (fetched by the create/edit modal), same split as `EmployeeForm` |
| `isSaving` / `error` | — | Submit lifecycle, same shape as `BranchForm`/`EmployeeForm` |

## Relationships

```text
Vehicle (many) ──── (1) Branch
```

`Vehicle.branchId` references a `Branch` (from the existing Branches module) — read-only from this
feature's perspective: `VehicleForm` consumes `branchService.getBranches()` to populate a selector
but never creates, edits, or deactivates a branch itself. Per the spec's explicit Assumption, there
is **no relationship to Employees** (no driver assignment) — `types/vehicle.ts` is otherwise
self-contained.
