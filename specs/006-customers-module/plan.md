# Implementation Plan: Customer Management Module

**Branch**: `006-customers-module` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-customers-module/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a full Customers module under `src/features/customers/`, entirely new on the frontend, reusing
the modal-based UI pattern consolidated across Branches/Employees/Vehicles (list with filters +
dropdown row actions, `ConfirmDialog` for deactivate/reactivate, create/edit as modals — no routed
pages). The distinguishing complexity here is that a customer is one of two immutable subtypes —
`Individual` or `Business` — each with its own required fields and its own independently-scoped
uniqueness rule (government id for Individual, tax id for Business), served by **two separate
creation endpoints** rather than one. No backend gap exists this time: `GET /api/customers`
already supports `onlyActive` from day one, and role gating (`BranchManager` full access,
`Operator` read-only) already matches the Branches pattern exactly — confirmed directly against
`CustomerController.cs`'s per-action `[Authorize]` attributes at plan time, not assumed.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2

**Primary Dependencies**: React 19, React Router 7, Tailwind CSS 4, native `fetch`, the project's
own reusable components (`Select`, `Pagination`, `ConfirmDialog`, `RequiredMark`) and shadcn/ui
primitives already installed (`Button`, `DropdownMenu`). **No new dependency is introduced by this
feature.**

**Storage**: N/A — the backend is the system of record; the frontend holds no persistent customer
state beyond in-memory component/list state, same as the other three modules.

**Testing**: No automated test suite exists in this repository. Verification is manual:
`tsc -b`/`tsc --noEmit`, `eslint` on touched files, `vite build`, plus the scenarios in
`quickstart.md` run against the real backend.

**Target Platform**: Modern desktop web browsers, served by Vite dev server / static build

**Project Type**: Single-page web application (frontend only), consuming the external
ShipmentTracker REST API

**Performance Goals**: List lookup in under 30 seconds for any directory size (spec SC-001) — no
new formal latency target beyond what pagination already provides for the other three modules

**Constraints**:
- Must not modify the backend — unlike Vehicles, no backend gap exists here to fix.
- No dependency beyond what's already installed — reuse `Select`/`Pagination`/`ConfirmDialog`/
  `RequiredMark`/`DropdownMenu` before considering anything new (Constitution Principle II).
- Work lands as independently revertible slices matching the spec's five user stories (list,
  detail, create, edit, deactivate/reactivate), not one combined change (Principle III).
- All backend calls go through a new `services/customerService.ts` — no component in
  `features/customers/` calls `fetch` directly (Principle I).
- The two real creation endpoints (`POST /api/customers/individual`,
  `POST /api/customers/business`) MUST stay as two distinct service functions — no client-side
  "unified create" endpoint invented that doesn't exist server-side.

**Scale/Scope**: Two roles interact with this module (`BranchManager` full access, `Operator`
read-only; `SuperAdmin` inherits `BranchManager` access via the existing bypass) — same shape as
Branches, not Employees/Vehicles. One entity (`Customer`) with two mutually-exclusive detail
shapes (`IndividualDetailDto`/`BusinessDetailDto`), no relationship to any other module's entity.
One new route (`/customers`); no `/customers/new` or `/customers/:id/edit` routes, since
create/edit are modals per the now-consolidated precedent.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | New code follows the `features/<module>/` layering already used for `branches`/`employees`/`vehicles`; `customerService.ts` is the only `fetch` caller for this domain; the type-conditional mapping logic (`toUpdateCustomerDto`) lives in `types/customer.ts`, not inline in components | PASS |
| II. Minimal & Justified Dependencies | Zero new dependencies — reuses `Select`/`Pagination`/`ConfirmDialog`/`RequiredMark`/`DropdownMenu`, all already installed | PASS |
| III. Small, Reversible Changes | Tasks split per user story (list → detail → create → edit → deactivate/reactivate), matching the three prior modules' slicing | PASS |
| IV. Environment-Driven Configuration | No new configuration surface; customer endpoints live under the same `VITE_API_BASE_URL` root already used by every other service | PASS |
| V. Reusable, Type-Safe UI Components | A single `CustomerForm` (not two type-specific components) is the standalone, typed, mode-aware (`create`/`edit`) component shared across both customer types and both flows — see research.md Decision 4 for why one component beats two | PASS |

No violations identified — Complexity Tracking is intentionally omitted.

**Post-Phase 1 re-check**: `data-model.md`, `contracts/`, and `quickstart.md` introduce no new
entity beyond `Customer`/`IndividualDetailDto`/`BusinessDetailDto` (all already in the spec), no
new dependency, and no new configuration. Gate result unchanged: PASS on all five principles.

## Project Structure

### Documentation (this feature)

```text
specs/006-customers-module/
├── plan.md                      # This file (/speckit-plan command output)
├── research.md                  # Phase 0 output (/speckit-plan command)
├── data-model.md                # Phase 1 output (/speckit-plan command)
├── quickstart.md                # Phase 1 output (/speckit-plan command)
├── contracts/                   # Phase 1 output (/speckit-plan command)
│   └── customers-endpoint.md
└── tasks.md                     # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── AppRouter.tsx                     # MODIFIED — add a single /customers route
├── features/
│   └── customers/                        # NEW
│       ├── CustomerList.tsx              # list page: type + active/inactive filters, table
│                                          #   (display name resolved per row: FirstName+LastName
│                                          #   for Individual, BusinessName for Business),
│                                          #   per-row actions menu, "Nuevo cliente" button
│       ├── CustomerDetailModal.tsx       # read-only detail view, reuses the row's already-
│                                          #   fetched CustomerDetailDto (no extra fetch),
│                                          #   rendering the individual/business section
│                                          #   conditionally on `type`
│       ├── CustomerForm.tsx              # single form, mode-aware ("create"|"edit"); in create
│                                          #   mode shows a type selector that toggles which
│                                          #   type-specific fields render; in edit mode the type
│                                          #   is shown read-only (fixed from the fetched
│                                          #   customer) — see research.md Decision 4
│       ├── CustomerCreateModal.tsx       # modal wrapping CustomerForm in create mode; on submit
│                                          #   calls createIndividualCustomer or
│                                          #   createBusinessCustomer depending on the chosen type
│       └── CustomerEditModal.tsx         # modal wrapping CustomerForm in edit mode, pre-filled
│                                          #   from the row's CustomerDetailDto (no extra fetch)
├── services/
│   └── customerService.ts                # NEW — getCustomers/getCustomerById/
│                                          #   createIndividualCustomer/createBusinessCustomer/
│                                          #   updateCustomer/deactivateCustomer (credentials:
│                                          #   'include', throwIfNotOk from apiClient.ts)
└── types/
    ├── auth.ts                           # MODIFIED — activate the "customers" entry's href in
    │                                      #   SIDEBAR_MODULES; add it to
    │                                      #   SIDEBAR_MODULES_BY_ROLE.BranchManager AND
    │                                      #   .Operator (unlike Employees/Vehicles); add
    │                                      #   canViewCustomers(role)/canManageCustomers(role)
    └── customer.ts                       # NEW — CustomerType, CUSTOMER_TYPE_LABEL/OPTIONS,
                                           #   CustomerDetailDto, IndividualDetailDto,
                                           #   BusinessDetailDto, CreateIndividualCustomerDto,
                                           #   CreateBusinessCustomerDto, UpdateCustomerDto,
                                           #   toUpdateCustomerDto(customer), plus
                                           #   validateGovernmentId/validateTaxId format checks
```

**Structure Decision**: Follows the exact module layout already in place for `branches`/
`employees`/`vehicles` — a `features/customers/` folder for everything specific to this module, a
new `types/customer.ts` and `services/customerService.ts` at the existing shared (flat) layers. No
new top-level folders. The sidebar's domain grouping (`components/layout/Sidebar.tsx`,
`COMMERCIAL_MODULE_IDS`) already includes `"customers"` from the recent regrouping work — no
changes needed there beyond confirming it renders correctly once the module's `href` is activated.

## Decisions carried from the feature description (confirmed, not re-litigated)

- **Modals over routes**: create/edit/detail are modals from the start, not `/customers/new` or
  `/customers/:id/edit` routes — the now-fully-consolidated pattern from Branches (converted after
  the fact) → Employees (built as modals from the start) → Vehicles (same).
- **Two real creation endpoints stay two service functions**: `createIndividualCustomer` and
  `createBusinessCustomer` are never collapsed into one — see research.md Decision 3.
- **Dedicated `canViewCustomers`/`canManageCustomers`, not reused Branches helpers**: even though
  the role sets coincide today, `CustomerController` and `BranchController` are independent
  backend authorization rules on independent controllers — see research.md Decision 2 for the full
  rationale (same reasoning already applied when Employees/Vehicles considered and rejected
  reusing an existing same-shaped helper).
