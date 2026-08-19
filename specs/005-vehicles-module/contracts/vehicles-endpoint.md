# Consumed Contract: `/api/vehicles` (backend, external — with one in-scope change)

Reflects `ShipmentTracker.Web/Controllers/VehicleController.cs` and its DTOs/validators as
re-verified at plan time, **plus** the `onlyActive` addition this feature introduces (research.md
Decision 1). This project does not expose these endpoints — it only consumes them, except for this
one small, scoped backend change.

## `GET /api/vehicles` — roles: BranchManager

**Query params**: `onlyActive` (bool, default `true` — **NEW**, added by this feature; does not
exist yet as of plan time), `branchId` (number, optional), `page` (1-based, default 1), `pageSize`
(default 5, capped server-side at 50).

**Response**: `VehicleDto[]` as a plain JSON array body (same convention as
`/api/shipment`/`/api/branches`/`/api/employees`), with pagination metadata in headers:
`X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages`.

## `GET /api/vehicles/{id}` — roles: BranchManager

**Response**: single `VehicleDto` (200), active or inactive (no filter on this endpoint, unaffected
by the `onlyActive` change above), or 404 with `{ message }` if not found.

## `POST /api/vehicles` — roles: BranchManager

**Request body**: `CreateVehicleDto` (see data-model.md). **Response**: 201 with the created
`VehicleDto`, `Location` header `/api/vehicles/{id}`. On validation failure (structural, e.g.
missing field/future year/non-positive weight, **or** business rule, e.g. inactive/nonexistent
branch, duplicate plate): 400 with `{ errors: [{ property, message }] }` — same shape as
`/api/branches`/`/api/employees`, already handled by the existing `getErrorMessage` logic, no new
parsing needed.

## `PUT /api/vehicles/{id}` — roles: BranchManager

**Request body**: `UpdateVehicleDto` — a **full replacement**, including `isActive`. This is also
how a vehicle is reactivated (`isActive: true`). Same business-rule validation as create (active
branch, unique plate excluding the vehicle's own current record). **Response**: 200 with the
updated `VehicleDto`, 404 if not found, 400 with the same validation error shape as create.

## `DELETE /api/vehicles/{id}` — roles: BranchManager

Soft-deactivates the vehicle (`isActive = false`). **Response**: 204 No Content, or 404 if not
found. Idempotent — calling it again on an already-inactive vehicle still returns 204, not an
error.

## Backend change required by this feature

`GET /api/vehicles` must gain an `onlyActive` query parameter (default `true`), threaded through
`VehicleController.GetVehicles` → `IVehicleService.GetVehiclesAsync`/`VehicleService.GetVehiclesAsync`
→ the underlying filter expression (`x.IsActive == onlyActive` instead of the current hardcoded
`x.IsActive`). No DTO shape change, no new endpoint, no schema/migration — see research.md
Decision 1 for the full rationale and the exact three files touched.

## Frontend responsibility if this contract changes

All calls live in `src/services/vehicleService.ts` only — no other file constructs a
`/api/vehicles` URL or calls `fetch` for this module (Constitution Principle I). If the backend's
DTO shapes change, only `types/vehicle.ts` and `vehicleService.ts` need updating; UI components
consume the typed DTOs, not raw response shapes.
