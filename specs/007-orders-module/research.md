# Phase 0 Research: Order Management Module

No external technology research was needed — the stack is fixed by the constitution
(Principle II) and no new dependency is introduced. This phase instead confirms backend facts
directly against the real controller/service/validators and records the concrete decisions needed
before implementation.

## Decision 1 — Role gate re-verified against `OrderController.cs`; class-level, except `/convert`

**Finding** (re-checked at plan time, not assumed from the spec text): `OrderController` carries a
single class-level `[Authorize(Roles = Roles.BranchManager + "," + Roles.Operator)]`, applying to
create/list/detail-by-id/detail-by-number/update/confirm/cancel alike — no per-action split for
any of those seven actions. The sole exception is `POST /api/orders/{id}/convert`, which layers its
own action-level `[Authorize(Roles = Roles.BranchManager)]` on top:

| Action | Route | Roles |
|---|---|---|
| Create | `POST /api/orders` | `BranchManager`, `Operator` |
| List | `GET /api/orders` | `BranchManager`, `Operator` |
| Detail by id | `GET /api/orders/{id}` | `BranchManager`, `Operator` |
| Detail by number | `GET /api/orders/number/{orderNumber}` | `BranchManager`, `Operator` |
| Update | `PUT /api/orders/{id}` | `BranchManager`, `Operator` |
| Confirm | `POST /api/orders/{id}/confirm` | `BranchManager`, `Operator` |
| Cancel | `DELETE /api/orders/{id}` | `BranchManager`, `Operator` |
| Convert | `POST /api/orders/{id}/convert` | `BranchManager` only |

`SuperAdmin` gets the same access as `BranchManager` (and therefore as `Operator`, for the seven
shared actions) via the existing `SuperAdminAuthorizationHandler` bypass, the same verified
mechanism already relied on for every prior module.

## Decision 2 — Dedicated `canAccessOrders`/`canConvertOrders`, not reused from any other module

**Finding**: `canAccessOrders`'s role set (`BranchManager`+`Operator`) coincides with several
existing broad-access helpers today (e.g. `canViewBranches`), and `canConvertOrders`'s role set
(`BranchManager` only) coincides with `canManageShipments`/`canManageBranches`.

**Decision**: Add dedicated `canAccessOrders(role)` and `canConvertOrders(role)` to `types/auth.ts`
instead of reusing any existing helper.

- **Alternatives considered**: Reusing `canViewBranches` for general access and
  `canManageShipments` (or similar) for convert — rejected, same reasoning already applied for
  every prior module's permission helper: `OrderController` is an independent backend
  authorization surface from every other controller, and a role set matching another module's
  *today* is coincidence, not a shared rule. A dedicated pair keeps each helper a 1:1 mirror of its
  own backend source of truth, so if `OrderController`'s roles diverge later, only these two
  helpers need updating.
- **Naming note**: `canAccessOrders` (not `canViewOrders`/`canManageOrders`) is used deliberately —
  unlike Branches/Customers, there is no read/write split within the seven shared actions, so a
  "view vs. manage" pair would be misleading; one helper covers all seven, and the second
  (`canConvertOrders`) is a narrower, unrelated permission layered on top of the same population
  (every `canConvertOrders` truthy role is already `canAccessOrders` truthy, but not vice versa).

## Decision 3 — Client-side structural validation as one parameterized validator, not per-field helpers

**Finding**: `CreateOrderDtoValidator`/`UpdateOrderDtoValidator` are structurally identical (the
latter simply lacks `CustomerId`) and mix three kinds of pure, I/O-free rules: required fields,
numeric ranges (`> 0` for dimensions/weight, `>= 0` for price), and the HomePickup/DropOff
conditional block (mutual exclusivity between `PickupAddress`/`PickupScheduledAt` and
`OriginBranchId`, plus a future-date check on `PickupScheduledAt`). None of these touch the
database — all are safe to mirror client-side exactly (spec SC-002), unlike the Customer/Branch
existence-and-active checks, which stay server-only.

**Decision**: `types/order.ts` exports a single `validateOrderForm(values)` function returning a
list of field-scoped error messages (mirroring the shape of the backend's `{ property, message }`
array), covering all required fields, all four numeric ranges, and the HomePickup/DropOff
conditional block in one pass — rather than one exported function per rule.

- **Alternatives considered**: One exported function per rule (`validateRequired`,
  `validatePickupConsistency`, etc.), mirroring how Customers exports
  `validateGovernmentId`/`validateTaxId` separately — rejected here specifically because those two
  are independent, type-scoped checks called from different branches of the form; Order's rules are
  not independent (the HomePickup/DropOff block only makes sense evaluated together, several rules
  share the same `pickupType` condition), so one cohesive validator avoids re-deriving that shared
  condition in multiple places and produces the full error list in one call, matching how the
  backend's own validator evaluates the DTO as a whole.

## Decision 4 — `OrderForm`'s customer/branch selectors reuse existing services, unmodified

**Finding**: `getCustomers(onlyActive, type?, page, pageSize)` (`customerService.ts`) and
`getBranches(onlyActive, type?, page, pageSize)` (`branchService.ts`) already exist and return
`PagedResult<T>`; no new endpoint or service change is needed to source either selector's options.

**Decision**: `OrderForm`'s create-mode customer selector calls `getCustomers(true, undefined, 1,
<large page size>)` for active customers, following the exact pattern `VehicleForm` already uses
for its branch selector; the conditional origin-branch selector (shown only when `pickupType ===
"DropOff"`) calls `getBranches(true, undefined, 1, <large page size>)` the same way. Neither
selector needs pagination UI of its own — both fetch a single generously-sized page, matching the
existing precedent exactly (`VehicleCreateModal`'s `getBranches(true, undefined, 1, 50)` call).

- **Alternatives considered**: A dedicated lightweight "customer/branch picker" endpoint or a
  searchable async-select — rejected as unnecessary scope beyond what the spec requires and beyond
  what any prior module needed; the existing flat fetch-and-render-as-`Select`-options pattern is
  proven and sufficient at this system's scale.

## Decision 5 — Single mode-aware `OrderForm`, not two flow-specific form components

**Finding**: Create and edit share every field except `CustomerId` (create-only, per
`CreateOrderDto` vs. `UpdateOrderDto`), and both are validated by the identical structural ruleset
(Decision 3). Edit is only ever reachable for a `Pending` order (spec FR-007/FR-008).

**Decision**: Build one `OrderForm` component, mode-aware (`"create" | "edit"`):
- In **create** mode, it renders a customer selector (Decision 4); the pickup-type selector toggles
  between the HomePickup field group (address + scheduled time) and the DropOff field group
  (origin-branch selector), clearing the other group's values on switch — same clear-on-switch
  safety precedent as `CustomerForm`'s type selector.
- In **edit** mode, the customer is rendered as a fixed, non-editable label (sourced from the order
  being edited) instead of a selector — mirroring exactly how `CustomerForm` fixes the immutable
  type in edit mode, applied here to the immutable customer instead.

- **Alternatives considered**: Two separate components (`OrderCreateForm`/`OrderEditForm`) —
  rejected: nearly the entire field set and all structural validation would be duplicated for the
  sole difference of one selector-vs-label field, the same reasoning already applied and validated
  in `CustomerForm`'s Decision 4.

## Decision 6 — `ConfirmDialog` reused for three one-way transitions, not a toggle

**Finding**: Every prior module's `ConfirmDialog` usage models exactly one reversible boolean
(`isActive`), driven by a single `toggleTarget` state holding the row plus an implicit "flip it"
action. Orders has **three** distinct, one-way transitions available from different source
statuses on the *same* row — confirm (`Pending`→`Confirmed`), cancel (`Pending`→`Cancelled`),
convert (`Confirmed`→`Converted`) — never more than one of which is legal for a given row at a
time (spec FR-008/FR-010/FR-012/FR-015), so there's no ambiguity about which action a click means,
but the state shape must carry which action is intended, not just which row.

**Decision**: Generalize the existing `toggleTarget: T | null` pattern into
`actionTarget: { order: OrderDto; action: "confirm" | "cancel" | "convert" } | null`. `ConfirmDialog`
itself is reused unmodified — only its `title`/`message`/`confirmLabel`/`onConfirm` props are
derived from `actionTarget.action` instead of from an `isActive` boolean, and the dispatch inside
`onConfirm` calls `confirmOrder`/`cancelOrder`/`convertOrder` based on that same field. A successful
convert additionally opens `ConvertResultModal` with the returned `ConvertOrderResultDto` before
the list reloads.

- **Alternatives considered**:
  - *Three separate dialog state variables* (one boolean + target per action) — rejected: three
    parallel `useState` pairs for what is conceptually one "pending confirmation" concept adds
    bookkeeping without benefit, since at most one is ever active at a time anyway.
  - *A dedicated non-`ConfirmDialog` component for order transitions* — rejected: `ConfirmDialog` is
    already fully generic (title/message/confirmLabel/onConfirm/onCancel/isConfirming), so building
    a parallel component would duplicate an existing, working primitive for no functional gain —
    consistent with Constitution Principle V (reuse over duplication).

## Decision 7 — Cancel's non-idempotency is surfaced via the existing `ApiError` path, not pre-empted

**Finding**: Unlike every other module's `DELETE` (idempotent soft-deactivate from any prior
state), `DELETE /api/orders/{id}` returns `400` if the order is not `Pending` — including an
already-`Cancelled` order (contracts/orders-api-contract.md). Because the cancel action is only
ever exposed on rows the list already knows are `Pending` (Decision 6, FR-012), a genuine 400 here
can only happen from a stale row (another user/tab changed the order's status between page load and
the click) — a race, not a normal-path outcome.

**Decision**: No client-side idempotency guard is added before calling `cancelOrder`. If the
backend returns 400 (stale row), the existing `ApiError`/error-surfacing pattern already used by
every other module's write actions displays the message as-is, and the list is left for the user
to manually refresh — no special-cased retry or silent success is invented for this edge case.

- **Alternatives considered**: Re-fetching the order's current status client-side immediately
  before cancelling, to pre-empt a stale 400 — rejected as unnecessary complexity for a rare race
  condition already handled correctly (if bluntly) by surfacing the server's own explanation, per
  spec Edge Cases ("the system MUST block the action and clearly explain that the order is no
  longer in a state that allows it").

## Decision 8 — Reused vs. new UI primitives

**Finding**: Every primitive needed already exists in this project — `Select` (project's own),
`Pagination`, `ConfirmDialog` (`components/ConfirmDialog.tsx`), `RequiredMark`
(`components/RequiredMark.tsx`), `Button`, `DropdownMenu`/`DropdownMenuContent`/
`DropdownMenuItem`/`DropdownMenuTrigger`.

**Decision**: Build `OrderList`/`OrderDetailModal`/`OrderForm`/`ConvertResultModal` as plain
composed Tailwind markup reusing those primitives, exactly mirroring the equivalent components in
the four prior modules. No new UI kit component, no CLI install.

## Decision 9 — Default page size

**Finding**: `OrderController.GetOrders`'s default is `pageSize = 5` (same convention as every
other module), clamped server-side to a max of 50 (never rejected).

**Decision**: `orderService.ts` exports `DEFAULT_PAGE_SIZE = 5`, matching the backend default —
consistent with the standard already established across all four prior modules.

## Decision 10 — Order-number search as a real `orderNumberContains` filter on the paginated list (superseded)

**Original finding (at plan time)**: `GET /api/orders/number/{orderNumber}` was the only
order-number lookup the backend exposed — an exact-match, single-result endpoint, not a
`customerId`/`status`-style query parameter on the paginated list.

**Original decision (superseded)**: `OrderList.tsx` used a small text-input search affordance that
called `getOrderByNumber(orderNumber)` directly, requiring an exact match and returning at most one
result (404 → "not found").

**Revised finding**: after shipping, exact-match search proved too strict for real use — a user
typing part of an order number (not the full `ORD-YYYYMMDD-XXXX` string) got no results instead of
the orders they were actually looking for. Unlike the deferred `customerId` filter (Decision 11),
this was a genuine backend gap worth closing, following the same precedent as the `onlyActive`
gaps fixed for Employees/Vehicles in prior modules.

**Revised decision**: `GET /api/orders` (backend repo, `OrderController.cs`/`OrderService.cs`/
`IOrderRepository`) was extended with an optional `orderNumberContains` query parameter — a
case-insensitive substring match on `OrderNumber`, composed with `customerId`/`status` via the same
`Expression<Func<Order, bool>>` filter-building pattern already used for those two (now covering
all `2^3` combinations of the three optional filters). `orderService.ts`'s `getOrders` gained a
matching `orderNumberContains` parameter, and `OrderList.tsx`'s debounced search input now feeds it
directly into the same paginated `getOrders` call the status filter already uses — no more separate
exact-match code path, no more client-side 404-as-empty-result handling. `getOrderByNumber` remains
in `orderService.ts` (the real endpoint is unchanged and still useful for an exact, single-result
lookup elsewhere) but is no longer called from `OrderList.tsx`.

- **Alternatives considered**: Client-side substring filtering over a single large fetched page
  (no backend change) — rejected as a silent scale ceiling (only searches within the first ~50
  orders matching the active status filter, not the full history); a dedicated bulk-join of all
  customers as part of the same fix — out of scope, unrelated to this specific gap.

## Decision 11 — `customerId` list filter deferred out of this feature's UI

**Finding**: `GET /api/orders` does accept an optional `customerId` query parameter
(contracts/orders-api-contract.md), but exposing it usefully in `OrderList.tsx` would require its
own customer picker embedded in the filter row — a UI element `getCustomers` supports, but the
spec's User Story 1 only commits to a status filter ("con un filtro por estado (y opcionalmente por
cliente)" was explicitly hedged as optional in the originating feature description, and spec.md's
FR-002 only requires the status filter).

**Decision**: `orderService.ts`'s `getOrders` signature includes `customerId` as an optional
parameter (so the capability exists in the service layer, matching the real endpoint), but
`OrderList.tsx`'s UI in this feature only wires up the status filter — no customer-filter `Select`
is built. This keeps the UI slice matching exactly what spec.md commits to (FR-002), while leaving
the service layer already correct if a future feature adds the picker.

- **Alternatives considered**: Building the customer filter now — rejected as scope beyond what
  spec.md's Functional Requirements actually commit to; adding it speculatively would violate
  Constitution Principle III (small, reversible changes scoped to what was requested).

## Decision 12 — Customer is displayed by id, not by resolved name, in list and detail

**Finding**: `OrderDto` (data-model.md) carries only `customerId: number` — no nested customer
name/email. Resolving it to a display name would mean either an extra `getCustomers`/
`getCustomerById` fetch per row (N+1 fetches for the list) or a client-side join against a
separately fetched full customer list — both beyond what any prior module needed and beyond what
spec.md's FR-001/FR-003 literally commit to ("customer" is listed as a column, not "customer
name").

**Decision**: `OrderList` and `OrderDetailModal` display the customer as `Cliente #<customerId>` —
a plain, no-extra-fetch label. `OrderForm`'s create-mode customer selector is the only place a
resolved customer name/email appears (Decision 4), since that selector already fetches the active
customer list for its `Select` options regardless.

- **Alternatives considered**: Fetching each row's customer via `getCustomerById` to show a real
  name — rejected as an N+1 fetch pattern with no precedent in this codebase and no spec
  requirement forcing it; resolving all pages' customers via one bulk `getCustomers` call and
  joining client-side — rejected as unnecessary complexity for a first version, deferred alongside
  the customer list filter (Decision 11) if ever needed.
