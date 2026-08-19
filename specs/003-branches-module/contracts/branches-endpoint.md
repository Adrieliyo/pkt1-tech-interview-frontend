# Consumed Contract: `/api/branches` (backend, external)

Reflects `ShipmentTracker.Web/Controllers/BranchController.cs` and its DTOs/validators as
re-verified at plan time. This project does not expose these endpoints — it only consumes them.

## `GET /api/branches` — roles: BranchManager, Operator

**Query params**: `onlyActive` (bool, default `true`), `type` (`BranchType` string, optional),
`page` (1-based, default 1), `pageSize` (default 5, capped server-side at 50).

**Response**: `BranchDto[]` as a plain JSON array body (same convention as `/api/shipment`), with
pagination metadata in headers: `X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages`.

## `GET /api/branches/{id}` — roles: BranchManager, Operator

**Response**: single `BranchDto` (200), or 404 with `{ message }` if not found.

## `POST /api/branches` — roles: BranchManager

**Request body**: `CreateBranchDto` (see data-model.md). **Response**: 201 with the created
`BranchDto`, `Location` header `/api/branches/{id}`. On validation failure: 400 with
`{ errors: [{ property, message }] }` (same shape as every other validated endpoint in this
backend — reuse the existing `getErrorMessage` handling, no new parsing needed).

## `PUT /api/branches/{id}` — roles: BranchManager

**Request body**: `UpdateBranchDto` — a **full replacement**, including `isActive` and the
complete 7-entry `schedule`. This is also how a branch is reactivated (`isActive: true`).
**Response**: 200 with the updated `BranchDto`, 404 if not found, 400 with the same validation
error shape as create.

## `DELETE /api/branches/{id}` — roles: BranchManager

Soft-deactivates the branch (`isActive = false`). **Response**: 204 No Content, or 404 if not
found. Idempotent — calling it again on an already-inactive branch still returns 204, not an
error.

## Frontend responsibility if this contract changes

All five calls live in `src/services/branchService.ts` only — no other file constructs a
`/api/branches` URL or calls `fetch` for this module (Constitution Principle I). If the backend's
DTO shapes change, only `types/branch.ts` and `branchService.ts` need updating; UI components
consume the typed DTOs, not raw response shapes.
