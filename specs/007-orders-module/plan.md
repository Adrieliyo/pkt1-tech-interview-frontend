# Implementation Plan: Order Management Module

**Branch**: `007-orders-module` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-orders-module/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a full Orders module under `src/features/orders/`, entirely new on the frontend, reusing the
modal-based UI pattern consolidated across Branches/Employees/Vehicles/Customers (list with
filters + dropdown row actions, `ConfirmDialog` for state-changing actions, create/edit as modals
— no routed pages). The distinguishing complexity here is that Order is the first module with a
genuine multi-step, one-way status lifecycle instead of an active/inactive boolean: **Pending →
Confirmed → Converted** or **Pending → Cancelled**, with each of edit/confirm/cancel/convert legal
only from a specific source status. `ConfirmDialog`'s existing `toggleTarget` pattern is reused but
generalized from "one boolean to flip" to "one of three possible transitions to fire," parameterized
per action rather than derived from `isActive`. No backend gap exists: all eight endpoints already
exist and were verified directly against `OrderController.cs` at plan time, not assumed. Role
gating is a new shape too — the whole module (create/list/detail/edit/confirm/cancel) is open to
both `BranchManager` and `Operator` alike (class-level `[Authorize]`), except `/convert`, which
carries its own narrower `[Authorize(Roles = BranchManager)]` at the action level.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2

**Primary Dependencies**: React 19, React Router 7, Tailwind CSS 4, native `fetch`, the project's
own reusable components (`Select`, `Pagination`, `ConfirmDialog`, `RequiredMark`) and shadcn/ui
primitives already installed (`Button`, `DropdownMenu`). Also reuses two existing services from
prior modules — `getCustomers` (`customerService.ts`) for the create form's customer selector and
`getBranches` (`branchService.ts`) for the conditional origin-branch selector. **No new dependency
is introduced by this feature.**

**Storage**: N/A — the backend is the system of record; the frontend holds no persistent order
state beyond in-memory component/list state, same as the other four modules.

**Testing**: No automated test suite exists in this repository. Verification is manual:
`tsc -b`/`tsc --noEmit`, `eslint` on touched files, `vite build`, plus the scenarios in
`quickstart.md` run against the real backend.

**Target Platform**: Modern desktop web browsers, served by Vite dev server / static build

**Project Type**: Single-page web application (frontend only), consuming the external
ShipmentTracker REST API

**Performance Goals**: List lookup in under 30 seconds for any list size (spec SC-001) — no new
formal latency target beyond what pagination already provides for the other four modules

**Constraints**:
- Must not modify the backend — all eight endpoints (`POST /api/orders`, `GET /api/orders`,
  `GET /api/orders/{id}`, `GET /api/orders/number/{orderNumber}`, `PUT /api/orders/{id}`,
  `POST /api/orders/{id}/confirm`, `DELETE /api/orders/{id}`, `POST /api/orders/{id}/convert`)
  already exist exactly as needed.
- No dependency beyond what's already installed — reuse `Select`/`Pagination`/`ConfirmDialog`/
  `RequiredMark`/`DropdownMenu`/`getCustomers`/`getBranches` before considering anything new
  (Constitution Principle II).
- Work lands as independently revertible slices matching the spec's seven user stories (list,
  detail, create, edit, confirm, cancel, convert), not one combined change (Principle III).
- All backend calls go through a new `services/orderService.ts` — no component in
  `features/orders/` calls `fetch` directly (Principle I).
- `UpdateOrderDto` has no `customerId` — the edit flow MUST NOT offer a way to change an order's
  customer, matching the backend's actual contract, not just the UI's choice.
- `DELETE /api/orders/{id}` (cancel) is **not** idempotent from a non-Pending state, unlike every
  other module's `DELETE` (soft-deactivate) — the frontend must not assume repeating it is always
  safe, and must surface the resulting 400 clearly when it happens (e.g. a stale row).

**Scale/Scope**: Two permission tiers interact with this module: general access
(`BranchManager`+`Operator`+`SuperAdmin` — list/detail/create/edit-while-pending/confirm/cancel)
and a narrower convert-only permission (`BranchManager`+`SuperAdmin`). One primary entity (`Order`)
with a four-value status enum driving which actions are legal, plus a lightweight
`ConvertOrderResultDto` shown only as a one-time confirmation. Two soft cross-module
dependencies (reads only): `getCustomers` for the create form's customer picker, `getBranches` for
the conditional origin-branch picker. One new route (`/orders`); no `/orders/new` or
`/orders/:id/edit` routes, since create/edit are modals per the now-consolidated precedent across
four prior modules.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | New code follows the `features/<module>/` layering already used for `branches`/`employees`/`vehicles`/`customers`; `orderService.ts` is the only `fetch` caller for this domain; client-side structural validation (required fields, HomePickup/DropOff consistency, numeric ranges) lives in `types/order.ts`, not inline in components | PASS |
| II. Minimal & Justified Dependencies | Zero new dependencies — reuses `Select`/`Pagination`/`ConfirmDialog`/`RequiredMark`/`DropdownMenu`, plus the already-existing `getCustomers`/`getBranches` service functions | PASS |
| III. Small, Reversible Changes | Tasks split per user story (list → detail → create → edit → confirm → cancel → convert), matching the four prior modules' slicing | PASS |
| IV. Environment-Driven Configuration | No new configuration surface; order endpoints live under the same `VITE_API_BASE_URL` root already used by every other service | PASS |
| V. Reusable, Type-Safe UI Components | A single `OrderForm` (not separate create/edit components) handles both flows, mode-aware like `CustomerForm`; the three state-transition confirmations (confirm/cancel/convert) reuse the existing generic `ConfirmDialog`, generalized to carry an explicit action rather than an implicit `isActive` flip — see research.md Decision 6 | PASS |

No violations identified — Complexity Tracking is intentionally omitted.

**Post-Phase 1 re-check**: `data-model.md`, `contracts/`, and `quickstart.md` introduce no new
entity beyond `Order`/`ConvertOrderResult` (both already in the spec), no new dependency, and no
new configuration. Gate result unchanged: PASS on all five principles.

## Project Structure

### Documentation (this feature)

```text
specs/007-orders-module/
├── plan.md                      # This file (/speckit-plan command output)
├── research.md                  # Phase 0 output (/speckit-plan command)
├── data-model.md                # Phase 1 output (/speckit-plan command)
├── quickstart.md                # Phase 1 output (/speckit-plan command)
├── contracts/                   # Phase 1 output (/speckit-plan command)
│   └── orders-endpoint.md
└── tasks.md                     # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── AppRouter.tsx                     # MODIFIED — add a single /orders route
├── features/
│   └── orders/                           # NEW
│       ├── OrderList.tsx                 # list page: status filter, table (order number,
│                                          #   customer, status, service type, created date),
│                                          #   per-row actions menu (Ver detalles, Editar,
│                                          #   Confirmar, Cancelar, Convertir a envío — each shown
│                                          #   only when legal for that row's status/permission),
│                                          #   "Nueva orden" button, order-number search box (US2)
│       ├── OrderDetailModal.tsx          # read-only detail view, reuses the row's already-
│                                          #   fetched OrderDto (no extra fetch), rendering the
│                                          #   pickup-method-specific section conditionally
│       ├── OrderForm.tsx                 # single form, mode-aware ("create"|"edit"); customer
│                                          #   selector (via getCustomers) shown only in create
│                                          #   mode — fixed/read-only in edit mode; pickup-type
│                                          #   selector toggles between HomePickup fields
│                                          #   (address + scheduled time) and DropOff's origin-
│                                          #   branch selector (via getBranches)
│       ├── OrderCreateModal.tsx          # modal wrapping OrderForm in create mode; on submit
│                                          #   calls createOrder
│       ├── OrderEditModal.tsx            # modal wrapping OrderForm in edit mode, pre-filled from
│                                          #   the row's OrderDto (no extra fetch); only reachable
│                                          #   for Pending orders
│       └── ConvertResultModal.tsx        # one-time confirmation shown after a successful
│                                          #   convert, displaying the new shipment's trackingNumber
│                                          #   (spec SC-006) — no navigation to Shipments required
├── services/
│   └── orderService.ts                   # NEW — getOrders/getOrderById/getOrderByNumber/
│                                          #   createOrder/updateOrder/confirmOrder/cancelOrder/
│                                          #   convertOrder (credentials: 'include', throwIfNotOk
│                                          #   from apiClient.ts)
└── types/
    ├── auth.ts                           # MODIFIED — activate the "orders" entry's href in
    │                                      #   SIDEBAR_MODULES; add it to
    │                                      #   SIDEBAR_MODULES_BY_ROLE.BranchManager AND .Operator
    │                                      #   (both already have full backend access); add
    │                                      #   canAccessOrders(role)/canConvertOrders(role)
    └── order.ts                          # NEW — OrderStatus/SERVICE_TYPE/PICKUP_TYPE labels +
                                           #   options, OrderDto, CreateOrderDto, UpdateOrderDto,
                                           #   ConvertOrderResultDto, and a structural validator
                                           #   for the HomePickup/DropOff + required-field +
                                           #   numeric-range rules (research.md Decision 3)
```

**Structure Decision**: Follows the exact module layout already in place for `branches`/
`employees`/`vehicles`/`customers` — a `features/orders/` folder for everything specific to this
module, a new `types/order.ts` and `services/orderService.ts` at the existing shared (flat)
layers. No new top-level folders. The sidebar's domain grouping
(`components/layout/Sidebar.tsx`, `COMMERCIAL_MODULE_IDS`) already includes `"orders"` from the
recent regrouping work — no changes needed there beyond confirming it renders correctly once the
module's `href` is activated.

## Decisions carried from the feature description (confirmed, not re-litigated)

- **Modals over routes**: create/edit/detail are modals from the start, not `/orders/new` or
  `/orders/:id/edit` routes — the now-fully-consolidated pattern from Branches → Employees →
  Vehicles → Customers.
- **No active/inactive toggle exists for Orders**: unlike every prior module, there is no
  deactivate/reactivate pair. `ConfirmDialog` is reused for three distinct one-way transitions
  (confirm/cancel/convert) instead — see research.md Decision 6.
- **Dedicated `canAccessOrders`/`canConvertOrders`, not reused helpers from any other module**:
  even though `canAccessOrders`'s role set (`BranchManager`+`Operator`) coincides with several
  other modules' broad-access helpers today, `OrderController` is an independent backend
  authorization surface — see research.md Decision 2 for the full rationale (same reasoning
  already applied when Employees/Vehicles/Customers considered and rejected reusing an
  existing same-shaped helper).
- **`CustomerId` is create-only, never editable**: `OrderForm`'s customer selector is shown only in
  create mode; in edit mode the customer is rendered as a fixed label, matching `UpdateOrderDto`
  having no `customerId` field at all.
