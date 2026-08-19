# Phase 1 Data Model: Employee Management Module

## Extended types (`src/types/employee.ts`)

### EmployeeRole (already exists — string literal union, mirrors backend `EmployeeRole` enum)

```ts
type EmployeeRole = "Operator" | "Driver" | "WarehouseStaff" | "BranchManager";
```

**NEW**: `EMPLOYEE_ROLE_LABEL: Record<EmployeeRole, string>` — Spanish display labels, same
pattern as `BRANCH_TYPE_LABEL`/`SHIPMENT_STATUS_LABEL` (e.g. "Operador", "Conductor", "Personal de
almacén", "Gerente de sucursal" — exact wording finalized during implementation). **NEW**:
`EMPLOYEE_ROLE_OPTIONS: Array<{ value: EmployeeRole; label: string }>`, same shape as
`BRANCH_TYPE_OPTIONS`.

### EmployeeDto (already exists — mirrors backend `EmployeeDto.cs`, unchanged by this feature)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | |
| `branchId` | `number` | |
| `firstName` | `string` | |
| `lastName` | `string` | |
| `email` | `string` | Unique across all employees, active or inactive |
| `phone` | `string \| null` | Optional |
| `role` | `EmployeeRole` | |
| `employeeNumber` | `string` | Unique across all employees, active or inactive |
| `hireDate` | `string` | Date-only (`"YYYY-MM-DD"`), no time component |
| `isActive` | `boolean` | |
| `createdAt` | `string` | ISO date |
| `updatedAt` | `string \| null` | `null` until the first `PUT` |

### CreateEmployeeDto (NEW — mirrors backend `CreateEmployeeDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `branchId` | `number` | Must reference an existing, active branch (server-validated) |
| `firstName` | `string` | Required, non-empty |
| `lastName` | `string` | Required, non-empty |
| `email` | `string` | Required, valid email format |
| `phone` | `string \| null` | Optional |
| `role` | `EmployeeRole \| null` | Nullable to mirror backend's "omitted vs explicit" distinction; UI always sets it before submit |
| `employeeNumber` | `string` | Required, non-empty |
| `hireDate` | `string` | Required (date-only) |

### UpdateEmployeeDto (NEW — mirrors backend `UpdateEmployeeDto.cs`)

Same fields as `CreateEmployeeDto`, plus `isActive: boolean` (absent from `CreateEmployeeDto` — a
new employee is always created active). This is the **full-replacement** shape sent on every
`PUT /api/employees/{id}`, including reactivation (`isActive: true`).

### toUpdateEmployeeDto (NEW helper, mirrors `toUpdateBranchDto`)

```ts
function toUpdateEmployeeDto(employee: EmployeeDto): UpdateEmployeeDto {
  const { id, createdAt, updatedAt, ...rest } = employee;
  return rest; // { branchId, firstName, lastName, email, phone, role, employeeNumber, hireDate, isActive }
}
```

Used by both `EmployeeEditModal` (pre-filling the form) and the one-click reactivate row action
(research.md Decision 6) — a single place performing the `EmployeeDto` → `UpdateEmployeeDto` shape
conversion, same rationale as the Branches equivalent.

## UI state model

### `EmployeeList` (page)

| State | Type | Purpose |
|---|---|---|
| `employees` | `EmployeeDto[]` | Current page's rows (always active-only — the backend guarantees this, no client-side filtering needed) |
| `page` / `totalCount` | `number` | Drives `Pagination`, same pattern as `BranchList` |
| `branchFilter` | `number \| "all"` | Branch filter, populated from `branchService.getBranches()` |
| `roleFilter` | `EmployeeRole \| "all"` | Role filter |
| `detailEmployee` | `EmployeeDto \| null` | Employee currently shown in `EmployeeDetailModal` |
| `editEmployee` | `EmployeeDto \| null` | Employee currently shown in `EmployeeEditModal` |
| `isCreateModalOpen` | `boolean` | Drives `EmployeeCreateModal` |
| `toggleTarget` | `EmployeeDto \| null` | Drives the shared `ConfirmDialog` for deactivate/reactivate, same pattern as `BranchList`'s `toggleTarget` |

No `activeFilter` state exists here — deliberately, per research.md Decision 3.

### `EmployeeForm` (shared by create/edit)

| State | Type | Purpose |
|---|---|---|
| Base fields | `string`/`number \| null` per field | One controlled input per `CreateEmployeeDto`/`UpdateEmployeeDto` field |
| `branchOptions` | `BranchDto[]` | Loaded via `branchService.getBranches(true)` (active only) on mount, populates the branch `Select` |
| `isSaving` / `error` | — | Submit lifecycle, same shape as `BranchForm` |

## Relationships

```text
Employee (many) ──── (1) Branch
```

`Employee.branchId` references a `Branch` (from the existing Branches module) — read-only from
this feature's perspective: `EmployeeForm` consumes `branchService.getBranches()` to populate a
selector but never creates, edits, or deactivates a branch itself. No entity in this feature is
otherwise shared with or referenced by Shipments; the module's own data (role labels, DTOs) is
self-contained in `types/employee.ts`, matching the spec's stated scope boundary.
