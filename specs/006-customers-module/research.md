# Phase 0 Research: Customer Management Module

No external technology research was needed — the stack is fixed by the constitution
(Principle II) and no new dependency is introduced. This phase instead confirms backend facts
directly against the real controller/service/validators and records the concrete decisions needed
before implementation.

## Decision 1 — Role gate re-verified against `CustomerController.cs`; matches Branches, not Employees/Vehicles

**Finding** (re-checked at plan time, not assumed from the spec text): unlike
`EmployeeController`/`VehicleController` (one class-level `[Authorize]`), `CustomerController` has
**per-action** `[Authorize]` attributes, matching `BranchController`'s shape exactly:

| Action | Route | Roles |
|---|---|---|
| Create Individual | `POST /api/customers/individual` | `BranchManager` |
| Create Business | `POST /api/customers/business` | `BranchManager` |
| List | `GET /api/customers` | `BranchManager`, `Operator` |
| Detail | `GET /api/customers/{id}` | `BranchManager`, `Operator` |
| Update (incl. reactivate) | `PUT /api/customers/{id}` | `BranchManager` |
| Deactivate | `DELETE /api/customers/{id}` | `BranchManager` |

`SuperAdmin` gets the same access as `BranchManager` via the existing
`SuperAdminAuthorizationHandler` bypass, the same verified mechanism already relied on for every
prior module.

## Decision 2 — Dedicated `canViewCustomers`/`canManageCustomers`, not reused `canViewBranches`/`canManageBranches`

**Finding**: Decision 1 confirms the role sets for Customers are *identical today* to Branches
(`BranchManager`+`Operator` read, `BranchManager` write). It would be technically possible to
reuse `canViewBranches`/`canManageBranches` directly for this module.

**Decision**: Add dedicated `canViewCustomers(role)`/`canManageCustomers(role)` to `types/auth.ts`
instead of reusing the Branches helpers.

- **Alternatives considered**: Reusing `canViewBranches`/`canManageBranches` directly — rejected,
  same reasoning already applied for every prior module's permission helper (see
  `canViewEmployees` vs. `canManageShipments` in `types/auth.ts`'s own doc comments):
  `CustomerController` and `BranchController` are independent backend authorization rules on
  independent controllers that happen to resolve to the same role set *today*, not the same rule.
  A dedicated name keeps each helper a 1:1 mirror of its own backend source of truth, so if either
  controller's roles diverge later (e.g. Customers opens up to `WarehouseStaff`), only the
  relevant helper needs updating — no risk of an accidental behavior change to the other module.

## Decision 3 — Two creation endpoints stay two service functions, never unified

**Finding**: `CustomerController` exposes `POST /api/customers/individual` and
`POST /api/customers/business` as two genuinely separate actions, each bound to its own DTO
(`CreateIndividualCustomerDto`/`CreateBusinessCustomerDto`) — there is no single "create customer
with a type field" endpoint.

**Decision**: `customerService.ts` exposes `createIndividualCustomer(dto)` and
`createBusinessCustomer(dto)` as two distinct functions, each posting to its own real endpoint.
`CustomerCreateModal` is the only place that decides which one to call, based on the type chosen
in `CustomerForm`.

- **Alternatives considered**: A single `createCustomer(type, dto)` wrapper that branches
  internally — rejected as pure indirection with no benefit; it would hide which real endpoint is
  being hit and complicate the DTO type (would need a union parameter) for no gain, since the
  caller (`CustomerCreateModal`) already knows the type at the point of submission.

## Decision 4 — Single mode-aware `CustomerForm`, not two type-specific form components

**Finding**: The two subtypes share 6 base fields (email, phone, address, city, state, zip code,
country — plus country, matching `CustomerDetailDto`) and differ only in their type-specific
section (4 fields for Individual, 5 for Business). The type is chosen once at creation and is
immutable thereafter (spec FR-010, confirmed by `UpdateCustomerDto` having no `Type` field).

**Decision**: Build one `CustomerForm` component, mode-aware (`"create" | "edit"`):
- In **create** mode, it renders a type selector (Individual/Business) that toggles which
  type-specific field group is shown and required; changing the selector clears the other group's
  values so a stray value never gets silently submitted for the wrong type.
- In **edit** mode, the type selector is not editable (rendered as a fixed label, sourced from the
  customer being edited) — only that customer's actual type-specific field group is shown.

- **Alternatives considered**:
  - *Two separate components* (`IndividualCustomerForm`/`BusinessCustomerForm`) — rejected: the 6
    shared base fields would either be duplicated across both components or extracted into a third
    shared component anyway, and the edit flow would need to pick which of the two to render based
    on the fetched customer's type — strictly more files and branching for the same outcome a
    single mode/type-aware form already achieves cleanly.
  - *One form with all 9 type-specific fields always visible, disabling the inactive group* —
    rejected: would send confusing empty/disabled fields to the user and risks accidentally
    submitting stale values from the hidden group if the toggle logic has a bug; showing/hiding
    (not just disabling) is safer and matches how `BranchForm`'s schedule section always shows
    exactly the relevant controls.

## Decision 5 — Client-side format validation for CURP/RFC, not uniqueness

**Finding**: `CreateIndividualCustomerDtoValidator`/`UpdateCustomerDtoValidator` validate
`GovernmentId` against `^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$` (18-char official CURP shape);
`CreateBusinessCustomerDtoValidator`/`UpdateCustomerDtoValidator` validate `TaxId` against
`^[A-Z]{3}\d{6}[A-Z0-9]{3}$` (12-char official RFC persona moral shape). Both are pure format
checks with no I/O — safe to mirror client-side exactly. Uniqueness (email/government id/tax id)
is checked against the database and cannot be replicated client-side (spec Assumptions).

**Decision**: `types/customer.ts` exports `validateGovernmentId(value)`/`validateTaxId(value)`
(or one parameterized helper) implementing the identical two regexes, called by `CustomerForm`
before submit for immediate feedback (spec SC-002) — mirroring the precedent set by
`validateWeeklySchedule` in the Branches module. Uniqueness conflicts are never pre-empted
client-side; they surface via the existing `ApiError`/`getErrorMessage` pattern unchanged.

## Decision 6 — Reused vs. new UI primitives

**Finding**: Every primitive needed already exists in this project — `Select` (project's own),
`Pagination`, `ConfirmDialog` (`components/ConfirmDialog.tsx`), `RequiredMark`
(`components/RequiredMark.tsx`), `Button`, `DropdownMenu`/`DropdownMenuContent`/
`DropdownMenuItem`/`DropdownMenuTrigger`.

**Decision**: Build `CustomerList`/`CustomerDetailModal`/`CustomerForm` as plain composed Tailwind
markup reusing those primitives, exactly mirroring the equivalent components in the three prior
modules. No new UI kit component, no CLI install.

## Decision 7 — Reactivation as a one-click list action, using a real reload

**Finding**: `GET /api/customers` already supports `onlyActive` from day one (Decision 1's table),
so — like Vehicles and unlike Employees' original implementation — there's no risk of a
post-deactivate reload making "Reactivar" unreachable.

**Decision**: Add a "Desactivar"/"Reactivar" row action using the same `toggleTarget` +
`ConfirmDialog` pattern as `BranchList.tsx`/`VehicleList.tsx`, calling `updateCustomer(id,
toUpdateCustomerDto({ ...customer, isActive: true }))` for reactivation, and reloading the list
from the server (respecting the current type/active filters) after either action — the plain
`BranchList`/`VehicleList` pattern, matching Vehicles' research.md Decision 6 as direct precedent.

## Decision 8 — Default page size

**Finding**: `CustomerController.GetCustomers`'s default is `pageSize = 5` (same convention as
every other module).

**Decision**: `customerService.ts` exports `DEFAULT_PAGE_SIZE = 5`, matching the backend default —
consistent with the standard already established across all four modules.
