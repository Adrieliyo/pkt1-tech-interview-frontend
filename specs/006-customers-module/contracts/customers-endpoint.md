# Consumed Contract: `/api/customers` (backend, external)

Reflects `ShipmentTracker.Web/Controllers/CustomerController.cs` and its DTOs/validators as
re-verified at plan time. This project does not expose these endpoints — it only consumes them.

## `POST /api/customers/individual` — roles: BranchManager

**Request body**: `CreateIndividualCustomerDto` (see data-model.md). **Response**: 201 with the
created `CustomerDetailDto` (`type: "Individual"`, `individual` populated, `business: null`),
`Location` header `/api/customers/{id}`. On validation failure (structural, e.g. missing field/bad
email or CURP format, **or** business rule, e.g. duplicate email/government id): 400 with
`{ errors: [{ property, message }] }` — same shape as every other validated endpoint in this
backend, already handled by the existing `getErrorMessage` logic.

## `POST /api/customers/business` — roles: BranchManager

**Request body**: `CreateBusinessCustomerDto`. **Response**: 201 with the created
`CustomerDetailDto` (`type: "Business"`, `business` populated, `individual: null`), same
`Location`/error shape as above.

## `GET /api/customers` — roles: BranchManager, Operator

**Query params**: `onlyActive` (bool, default `true` — already supported, no gap to fix), `type`
(`CustomerType` string, optional), `page` (1-based, default 1), `pageSize` (default 5, capped
server-side at 50).

**Response**: `CustomerDetailDto[]` as a plain JSON array body, with pagination metadata in
headers: `X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages`.

## `GET /api/customers/{id}` — roles: BranchManager, Operator

**Response**: single `CustomerDetailDto` (200), active or inactive, or 404 with `{ message }` if
not found.

## `PUT /api/customers/{id}` — roles: BranchManager

**Request body**: `UpdateCustomerDto` — a **full replacement** of the shared fields plus
`isActive`, with only the fields matching the customer's real (immutable) type populated among the
type-specific ones; the other type's fields must be sent as `null`. This is also how a customer is
reactivated (`isActive: true`). Same business-rule validation as create, scoped by the customer's
actual type. **Response**: 200 with the updated `CustomerDetailDto`, 404 if not found, 400 with the
same validation error shape as create.

## `DELETE /api/customers/{id}` — roles: BranchManager

Soft-deactivates the customer (`isActive = false`). **Response**: 204 No Content, or 404 if not
found. Idempotent — calling it again on an already-inactive customer still returns 204, not an
error.

## Frontend responsibility if this contract changes

All calls live in `src/services/customerService.ts` only — no other file constructs a
`/api/customers` URL or calls `fetch` for this module (Constitution Principle I). If the backend's
DTO shapes change, only `types/customer.ts` and `customerService.ts` need updating; UI components
consume the typed DTOs, not raw response shapes.
