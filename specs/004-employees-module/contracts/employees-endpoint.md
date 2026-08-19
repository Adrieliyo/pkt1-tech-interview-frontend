# Consumed Contract: `/api/employees` (backend, external)

Reflects `ShipmentTracker.Web/Controllers/EmployeeController.cs` and its DTOs/validators as
re-verified at plan time. This project does not expose these endpoints — it only consumes them.

## `GET /api/employees` — roles: BranchManager

**Query params**: `branchId` (number, optional), `role` (`EmployeeRole` string, optional), `page`
(1-based, default 1), `pageSize` (default 5, capped server-side at 50). **No `onlyActive`
parameter exists** — the backend unconditionally filters to `IsActive == true` regardless of any
other filter combination (research.md Decision 3).

**Response**: `EmployeeDto[]` as a plain JSON array body (same convention as
`/api/shipment`/`/api/branches`), with pagination metadata in headers: `X-Total-Count`, `X-Page`,
`X-Page-Size`, `X-Total-Pages`.

## `GET /api/employees/{id}` — roles: BranchManager

**Response**: single `EmployeeDto` (200), active or inactive, or 404 with `{ message }` if not
found. Unlike the list endpoint, this one has no active filter at all.

## `POST /api/employees` — roles: BranchManager

**Request body**: `CreateEmployeeDto` (see data-model.md). **Response**: 201 with the created
`EmployeeDto`, `Location` header `/api/employees/{id}`. On validation failure (structural, e.g.
missing field/bad email format, **or** business rule, e.g. inactive/nonexistent branch, duplicate
email/employee number): 400 with `{ errors: [{ property, message }] }` — same shape as
`/api/branches`, already handled by the existing `getErrorMessage` logic, no new parsing needed.

## `PUT /api/employees/{id}` — roles: BranchManager

**Request body**: `UpdateEmployeeDto` — a **full replacement**, including `isActive`. This is also
how an employee is reactivated (`isActive: true`). Same business-rule validation as create (active
branch, unique email/employee number, excluding the employee's own current record from the
uniqueness check). **Response**: 200 with the updated `EmployeeDto`, 404 if not found, 400 with the
same validation error shape as create.

## `DELETE /api/employees/{id}` — roles: BranchManager

Soft-deactivates the employee (`isActive = false`). **Response**: 204 No Content, or 404 if not
found. Idempotent — calling it again on an already-inactive employee still returns 204, not an
error.

## Frontend responsibility if this contract changes

All calls live in `src/services/employeeService.ts` only — no other file constructs a
`/api/employees` URL or calls `fetch` for this module (Constitution Principle I). If the backend's
DTO shapes change, only `types/employee.ts` and `employeeService.ts` need updating; UI components
consume the typed DTOs, not raw response shapes. Note that `getDrivers` (pre-existing, used by
`RegisterEventModal`) calls the same `GET /api/employees` endpoint with `role=Driver` — this
feature's new `getEmployees` function is a more general sibling, not a replacement.
