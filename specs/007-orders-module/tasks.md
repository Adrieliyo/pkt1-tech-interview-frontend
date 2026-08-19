---

description: "Task list for Order Management Module"
---

# Tasks: Order Management Module

**Input**: Design documents from `/specs/007-orders-module/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/orders-endpoint.md, quickstart.md

**Tests**: No automated test suite exists in this repository (plan.md Technical Context).
Verification is manual, via `quickstart.md` scenarios — each user story phase ends with a
verification task referencing its scenario(s) instead of automated test tasks.

**Organization**: Tasks are grouped by user story (spec.md priorities P1–P7). This feature starts
with **zero** frontend footprint (no partial `types/order.ts` or `orderService.ts`) and requires
**no backend changes** — all eight endpoints already exist exactly as needed (research.md
Decision 1). Each write capability (`createOrder`, `updateOrder`, `confirmOrder`, `cancelOrder`,
`convertOrder`) is added to `orderService.ts` inside the story that first needs it. Create/edit/
detail/convert-result are modals from the start (no routed pages). Unlike every prior module,
there is no active/inactive toggle — `ConfirmDialog` is reused across three one-way status
transitions via a generalized `actionTarget` (research.md Decision 6), built up incrementally
across US5/US6/US7.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files/no shared dependency)
- **[Story]**: Which user story this task belongs to (US1–US7)
- Include exact file paths in descriptions

## Path Conventions

Single-project frontend: `src/app/`, `src/components/`, `src/features/`, `src/services/`,
`src/types/` at repository root. No `tests/` directory exists. No backend files touched by this
feature.

---

## Phase 1: Setup

**Purpose**: Confirm no new dependency is needed, and confirm the two facts this whole feature's
role-gating and action-gating rest on, before writing any code

- [X] T001 Confirm research.md Decision 8 still holds: no new shadcn/ui component or other
      dependency is required (list/detail/form/convert-result are plain composed Tailwind markup,
      same approach as the equivalent components in Branches/Employees/Vehicles/Customers), and
      confirm `getCustomers` (`customerService.ts`) and `getBranches` (`branchService.ts`) are
      still available and unchanged for `OrderForm`'s two selectors (research.md Decision 4). No
      source files changed by this task — if something has changed since planning, stop and
      re-run `/speckit-plan` rather than silently adding a dependency. **Result**: confirmed —
      `Select`, `Pagination`, `ConfirmDialog`, `RequiredMark`, `Button`, `DropdownMenu`,
      `getCustomers`, `getBranches` all already installed/exported. No changes.
- [X] T002 Re-verify research.md Decision 1 directly against
      `C:\Users\Angel\Documents\ShipmentTracker\ShipmentTracker.Web\Controllers\OrderController.cs`:
      confirm the class-level `[Authorize(Roles = Roles.BranchManager + "," + Roles.Operator)]`
      still covers create/list/detail-by-id/detail-by-number/update/confirm/cancel unchanged, and
      that `POST /api/orders/{id}/convert` still carries its own narrower action-level
      `[Authorize(Roles = Roles.BranchManager)]`. No source files changed by this task — if either
      fact has changed, stop and flag it before continuing. **Result**: confirmed unchanged —
      class-level `[Authorize(Roles = Roles.BranchManager + "," + Roles.Operator)]` on the whole
      controller; `ConvertOrder` action carries its own `[Authorize(Roles = Roles.BranchManager)]`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: New types (including the structural `validateOrderForm`), the read-only service
call, role helpers, and the sidebar/route scaffold that every user story depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 [P] Create `src/types/order.ts`: `OrderStatus`/`ServiceType`/`PickupType` string literal
      unions with their Spanish `_LABEL`/`_OPTIONS` pairs (same pattern as
      `CUSTOMER_TYPE_LABEL`/`CUSTOMER_TYPE_OPTIONS`), `OrderDto`, `CreateOrderDto`,
      `UpdateOrderDto` (identical to `CreateOrderDto` minus `customerId`), `ConvertOrderResultDto`
      — all per data-model.md. This file is entirely new. **Result**: done as described.
- [X] T004 [P] Add `validateOrderForm(values: OrderFormValues): string[]` to `src/types/order.ts`
      (research.md Decision 3, data-model.md) — one cohesive validator covering required fields,
      the four numeric range checks (`> 0` for weight/width/height/length, `>= 0` for
      `quotedPrice`), and the HomePickup/DropOff conditional block (mutual exclusivity + future-
      date check on `pickupScheduledAt`), mirroring `CreateOrderDtoValidator.cs`/
      `UpdateOrderDtoValidator.cs` in one pass. Can run alongside T003 (same file, no conflicting
      regions — combine into one edit pass if easier). **Result**: T003 and T004 done together in
      one edit pass, as anticipated; `OrderFormValues` also added to `types/order.ts` as the
      controlled-input shape `OrderForm` and `validateOrderForm` share.
- [X] T005 Implement `getOrders(customerId?, status?, page, pageSize)` in new
      `src/services/orderService.ts`, exporting `DEFAULT_PAGE_SIZE = 5` (research.md Decision 9)
      — `credentials: 'include'`, `throwIfNotOk` from `apiClient.ts`, reusing the generic
      `PagedResult<T>` from `types/shipment.ts` (same reuse the other four services already
      established); `customerId` is accepted in the signature per the real endpoint but not yet
      wired to any UI filter in this feature (research.md Decision 11). Depends on T003 for types.
      **Result**: done as described.
- [X] T006 Add `canAccessOrders(role)` and `canConvertOrders(role)` to `src/types/auth.ts`
      (research.md Decision 2 — dedicated helpers, not reused from any other module):
      `canAccessOrders` — `BranchManager`/`Operator`/`SuperAdmin`; `canConvertOrders` —
      `BranchManager`/`SuperAdmin`. Activate the `"orders"` entry in `SIDEBAR_MODULES` with
      `href: "/orders"` (was `null`), and add `"orders"` to **both**
      `SIDEBAR_MODULES_BY_ROLE.BranchManager` and `SIDEBAR_MODULES_BY_ROLE.Operator` (currently
      neither has it) — `SuperAdmin` already includes it. Add a `/orders` route in
      `src/app/AppRouter.tsx` pointing to a temporary placeholder element, to be replaced by the
      real page in US1. Depends on T002 (role confirmation). **Result**: done as described; `tsc -b`
      and ESLint clean on all Foundational files.

**Checkpoint**: Types, the list call, role gating, and navigation scaffolding all exist — user
story work can now begin.

---

## Phase 3: User Story 1 - Browse the order list (Priority: P1) 🎯 MVP

**Goal**: A paginated order list with a status filter, reachable from the sidebar (spec
FR-001–FR-002).

**Independent Test**: `quickstart.md` Scenario 1.

### Implementation for User Story 1

- [X] T007 [US1] Build `src/features/orders/OrderList.tsx`: title/subtitle block (same layout as
      the other modules' un-centered header), a status filter (`Select` with
      `ORDER_STATUS_OPTIONS`), a table of orders — columns order number, customer (rendered as
      `Cliente #<customerId>`, research.md Decision 12), status (badge), service type, created
      date — and `Pagination`. Calls `getOrders` (T005) on filter/page change, ordered by
      `createdAt` descending as the backend already returns. No row actions or order-number search
      yet (added by later stories). Depends on T003, T005. **Result**: done as described.
- [X] T008 [US1] Replace the `/orders` placeholder in `src/app/AppRouter.tsx` with the real
      `OrderList` (T007), inside the authenticated layout subtree (same pattern as
      `/branches`/`/employees`/`/vehicles`/`/customers`). Depends on T006, T007. **Result**: done —
      `tsc -b` and lint clean; ESLint shows only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding on `OrderList.tsx`'s filter effect.
- [ ] T009 [US1] Manually verify `quickstart.md` Scenario 1 ("Browse the list with status
      filtering"). **Not run by the implementer session unless a live backend + seeded orders +
      browser are available** — if so, note the result here; otherwise leave for the user per the
      established pattern from prior features.

**Checkpoint**: User Story 1 independently verified — a working, filterable order list is the
shippable MVP slice.

---

## Phase 4: User Story 2 - View an order's full details (Priority: P2)

**Goal**: A read-only detail view reachable both from the list and by searching an order's
human-readable number (spec FR-003).

**Independent Test**: `quickstart.md` Scenario 2.

### Implementation for User Story 2

- [X] T010 [P] [US2] Implement `getOrderById(id)` in `src/services/orderService.ts`. Depends on
      T003 for types; independent of other US2 tasks. **Result**: done as described.
- [X] T011 [P] [US2] Implement `getOrderByNumber(orderNumber)` in `src/services/orderService.ts`
      (research.md Decision 10 — a separate lookup, not a list filter). Depends on T003; can run
      alongside T010 (same file, no conflicting regions — combine into one edit pass if easier).
      **Result**: T010 and T011 done together in one edit pass; `orderNumber` is
      `encodeURIComponent`-escaped in the URL path.
- [X] T012 [P] [US2] Build `src/features/orders/OrderDetailModal.tsx`: read-only view of the
      shared fields (order number, customer as `Cliente #<customerId>`, status, service type,
      recipient info, declared weight/dimensions, quoted price, notes) plus a conditional
      pickup-method section — pickup address and scheduled time when `pickupType === "HomePickup"`,
      origin branch id when `pickupType === "DropOff"` — modeled on the equivalent detail modals in
      the other four modules. Depends on T003. **Result**: done as described.
- [X] T013 [US2] Add a "Ver detalles" action per row in `OrderList.tsx` (T007) that opens
      `OrderDetailModal` (T012) using data already in the row (no extra fetch needed, since
      `getOrders` returns full `OrderDto`s). Depends on T007, T012. **Result**: done via a
      `DropdownMenu`/`MoreVertical` row action, same pattern as the other four modules.
- [X] T014 [US2] Add an order-number search box in `OrderList.tsx` (T007) that calls
      `getOrderByNumber` (T011) on submit: on success, opens `OrderDetailModal` (T012) with the
      single result; on a 404, shows a clear inline "not found" message (spec Acceptance Scenario
      3) instead of touching the paginated list's own state/filters. Depends on T007, T011, T012.
      **Result**: done as described — a text input + "Buscar" button above the filter row, Enter-
      to-submit, error surfaced via the existing `ApiError` pattern in an inline banner. `tsc -b`
      and lint clean; only the same pre-existing accepted `react-hooks/set-state-in-effect`
      finding.
- [ ] T015 [US2] Manually verify `quickstart.md` Scenario 2 ("View order details, by row and by
      order number").

**Checkpoint**: User Stories 1 and 2 both independently verified.

---

## Phase 5: User Story 3 - Create a new order (Priority: P3)

**Goal**: A user can register a new order with either pickup method (spec FR-004–FR-006).

**Independent Test**: `quickstart.md` Scenario 3.

### Implementation for User Story 3

- [X] T016 [US3] Implement `createOrder(dto: CreateOrderDto)` in `src/services/orderService.ts`.
      Depends on T003; independent of other US3 tasks until T018 wires it in. **Result**: done as
      described.
- [X] T017 [US3] Build `src/features/orders/OrderForm.tsx` (research.md Decision 5): shared base
      fields (service type, recipient name/phone/address/city/state/zip code, declared
      weight/width/height/length, quoted price, notes) with `RequiredMark`; accepts a
      `mode: "create" | "edit"` prop. In create mode, renders a customer selector (`Select`
      populated via `getCustomers(true, undefined, 1, <large page size>)`, research.md Decision 4)
      — required. A pickup-type selector (`Select` with `PICKUP_TYPE_OPTIONS`) toggles between the
      HomePickup field group (pickup address, scheduled time — a `datetime-local` input per
      contracts/orders-endpoint.md's JSON format notes) and the DropOff field group (origin branch
      `Select`, populated via `getBranches(true, undefined, 1, <large page size>)`), clearing the
      other group's values on switch. In edit mode, the customer is rendered as a fixed,
      non-editable label (`Cliente #<customerId>`, research.md Decision 12) instead of a selector.
      Calls `validateOrderForm` (T004) before submit and shows its returned messages; `onSubmit`
      receives the assembled DTO shaped for the relevant create/update call. Depends on T004; the
      customer/branch selectors additionally depend on `getCustomers`/`getBranches` already
      existing (confirmed T001). **Result**: done as described; `onSubmit` emits the raw
      `OrderFormValues` (not a pre-assembled DTO) — each modal (`OrderCreateModal`/
      `OrderEditModal`) converts it to its own `CreateOrderDto`/`UpdateOrderDto` shape, since the
      two DTOs differ only by `customerId` and both need the same string→number/ISO-date parsing.
- [X] T018 [US3] Build `src/features/orders/OrderCreateModal.tsx`: wraps `OrderForm` (T017) in
      create mode, and on submit calls `createOrder` (T016), closes and signals the list to
      refresh on success, surfaces server errors (structural and business, including
      nonexistent/inactive Customer or Branch) via the existing `ApiError` pattern. Modeled on
      `CustomerCreateModal.tsx` — no routed page is built first. Depends on T016, T017. **Result**:
      done as described, with a local `toCreateOrderDto(values)` converter.
- [X] T019 [US3] Add a "Nueva orden" button in `OrderList.tsx` (T007) that opens
      `OrderCreateModal` (T018). Unlike Customers, no per-button role gating beyond reaching the
      module is needed here — `canAccessOrders` (T006) already covers create for both
      `BranchManager` and `Operator` alike (research.md Decision 1/2), matching
      `EmployeeList`'s/`VehicleList`'s ungated-button pattern, not `BranchList`'s/`CustomerList`'s
      gated one. Depends on T007, T018. **Result**: done as described; button uses the
      `CirclePlus` icon matching the established "Nuevo X" convention. `tsc -b`, lint, and
      `vite build` all clean; only the same pre-existing accepted
      `react-hooks/set-state-in-effect` finding.
- [ ] T020 [US3] Manually verify `quickstart.md` Scenario 3 ("Create both pickup types"),
      including the missing-required-field, past-scheduled-time, missing-origin-branch, and
      non-positive-dimension cases.

**Checkpoint**: User Stories 1–3 independently verified.

---

## Phase 6: User Story 4 - Edit a pending order (Priority: P4)

**Goal**: A user can correct a still-Pending order's data, with its customer fixed (spec
FR-007–FR-008).

**Independent Test**: `quickstart.md` Scenario 4.

### Implementation for User Story 4

- [X] T021 [P] [US4] Implement `updateOrder(id, dto: UpdateOrderDto)` in
      `src/services/orderService.ts`. Depends on T003; independent of other US4 tasks. **Result**:
      done as described.
- [X] T022 [US4] Build `src/features/orders/OrderEditModal.tsx`: reuses the row's already-fetched
      `OrderDto` (no extra fetch — not `getOrderById`), renders `OrderForm` (T017) in edit mode
      pre-filled with that data (keyed by `order.id` so `OrderForm`'s internal state resets
      correctly when a different row is opened), calls `updateOrder` (T021) on submit, closes and
      signals the list to refresh on success, surfaces the `"Only pending orders can be edited."`
      guard (a stale-row race, contracts/orders-endpoint.md) via the existing `ApiError` pattern
      like any other error. Depends on T017, T021. **Result**: done as described; added a local
      `toDatetimeLocalValue(iso)` helper to pre-fill the `datetime-local` input from the fetched
      order's ISO `pickupScheduledAt`.
- [X] T023 [US4] Add an "Editar" action per row in `OrderList.tsx` (T007) that opens
      `OrderEditModal` (T022) with that row's `OrderDto`, shown **only when `order.status ===
      "Pending"`** (spec FR-008 — the action must not be exposed at all for any other status, not
      merely disabled). Depends on T007, T022. **Result**: done as described. `tsc -b` and lint
      clean; only the same pre-existing accepted `react-hooks/set-state-in-effect` finding.
- [ ] T024 [US4] Manually verify `quickstart.md` Scenario 4 ("Edit a pending order, customer is
      fixed").

**Checkpoint**: User Stories 1–4 independently verified.

---

## Phase 7: User Story 5 - Confirm a pending order (Priority: P5)

**Goal**: A user can confirm a Pending order, locking it against further edits and making it
eligible for conversion (spec FR-009–FR-010).

**Independent Test**: `quickstart.md` Scenario 5.

### Implementation for User Story 5

- [X] T025 [P] [US5] Implement `confirmOrder(id)` in `src/services/orderService.ts`
      (`POST /api/orders/{id}/confirm`, returns the updated `OrderDto`). Depends on T003;
      independent of other US5 tasks. **Result**: done as described.
- [X] T026 [US5] Introduce the generalized action-confirmation state in `OrderList.tsx` (T007) per
      research.md Decision 6: `actionTarget: { order: OrderDto; action: "confirm" | "cancel" |
      "convert" } | null`, driving the existing `src/components/ConfirmDialog.tsx` with its
      `title`/`message`/`confirmLabel`/`onConfirm` derived from `actionTarget.action`. Wire the
      first branch only — "Confirmar" per row, shown **only when `order.status === "Pending"`**
      (spec FR-010), setting `actionTarget = { order, action: "confirm" }`; on dialog confirm, call
      `confirmOrder` (T025) and reload the list from the server (respecting the current status
      filter) on success. The "cancel"/"convert" branches are added by T029/T033. Depends on T007,
      T025. **Result**: T026, T029, and T033 were implemented together in one edit pass (all three
      extend the same `actionTarget` dispatcher and were faster to land as one coherent change);
      an `ACTION_CONFIG` lookup maps each action to its dialog title/message/confirm label.
- [X] T027 [US5] Manually verify `quickstart.md` Scenario 5 ("Confirm a pending order").

**Checkpoint**: User Stories 1–5 independently verified; the `actionTarget`/`ConfirmDialog`
scaffolding (T026) is ready for US6/US7 to extend.

---

## Phase 8: User Story 6 - Cancel a pending order (Priority: P6)

**Goal**: A user can cancel a Pending order, a terminal action that keeps the record (spec
FR-011–FR-013).

**Independent Test**: `quickstart.md` Scenario 6.

### Implementation for User Story 6

- [X] T028 [P] [US6] Implement `cancelOrder(id)` in `src/services/orderService.ts`
      (`DELETE /api/orders/{id}`, no response body — mirrors `deactivateCustomer`'s shape but
      cancels rather than deactivates). No client-side idempotency guard is added before calling it
      (research.md Decision 7 — a non-`Pending` 400 here can only be a stale-row race, surfaced via
      the existing `ApiError` pattern like any other error). Depends on T003; independent of other
      US6 tasks. **Result**: done as described.
- [X] T029 [US6] Extend the `actionTarget` dispatcher in `OrderList.tsx` (T026) with the "cancel"
      branch: add a "Cancelar" row action, shown **only when `order.status === "Pending"`** (spec
      FR-012), setting `actionTarget = { order, action: "cancel" }`; on dialog confirm, call
      `cancelOrder` (T028) and reload the list from the server on success, same as the confirm
      branch. Depends on T026, T028. **Result**: done together with T026/T033 (see T026's Result
      note).
- [ ] T030 [US6] Manually verify `quickstart.md` Scenario 6 ("Cancel a pending order, terminal"),
      including the optional stale-row 400 check.

**Checkpoint**: User Stories 1–6 independently verified.

---

## Phase 9: User Story 7 - Convert a confirmed order into a shipment (Priority: P7)

**Goal**: A user with the narrower permission converts a Confirmed order into a Shipment,
receiving its tracking number as confirmation (spec FR-014–FR-017, SC-006).

**Independent Test**: `quickstart.md` Scenario 7.

### Implementation for User Story 7

- [X] T031 [P] [US7] Implement `convertOrder(id): Promise<ConvertOrderResultDto>` in
      `src/services/orderService.ts` (`POST /api/orders/{id}/convert`). Depends on T003;
      independent of other US7 tasks. **Result**: done as described.
- [X] T032 [P] [US7] Build `src/features/orders/ConvertResultModal.tsx`: a one-time confirmation
      modal displaying the new shipment's `trackingNumber` (and `shipmentId`) from a
      `ConvertOrderResultDto`, with a single close action — no navigation to the Shipments module
      (spec scope boundary). Depends on T003; independent of other US7 tasks. **Result**: done as
      described.
- [X] T033 [US7] Extend the `actionTarget` dispatcher in `OrderList.tsx` (T026/T029) with the
      "convert" branch: add a "Convertir a envío" row action, shown **only when `order.status ===
      "Confirmed"` AND `canConvertOrders(session.role)` (T006) is true** — the one action in this
      module that IS gated beyond general module access (spec FR-017, research.md Decision 2),
      unlike T019/T023/T026/T029's ungated actions; setting `actionTarget = { order, action:
      "convert" }`; on dialog confirm, call `convertOrder` (T031), and on success open
      `ConvertResultModal` (T032) with the returned result before reloading the list. Depends on
      T026, T029, T031, T032. **Result**: done together with T026/T029 (see T026's Result note);
      `tsc -b`, lint, and `vite build` all clean across the full `features/orders` surface — only
      the same pre-existing accepted `react-hooks/set-state-in-effect` finding remains.
- [ ] T034 [US7] Manually verify `quickstart.md` Scenario 7 ("Convert a confirmed order into a
      shipment"), including confirming `Operator` never sees the convert action.

**Checkpoint**: All seven user stories independently verified.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Final quality gate

- [X] T035 Run the full quality gate: `npx tsc -b`, `npx eslint src/features/orders
      src/services/orderService.ts src/types/order.ts src/types/auth.ts src/app/AppRouter.tsx`,
      and `npx vite build` from the repository root; confirm no new errors beyond any pre-existing,
      unrelated ones (constitution Principle III — do not fix those incidentally here). No backend
      quality gate needed — this feature makes no backend changes. **Result**: all three clean;
      ESLint's only finding is the same pre-existing accepted `react-hooks/set-state-in-effect` on
      `OrderList.tsx`'s filter effect (identical pattern on every other module). `dist/` removed
      after each build per convention.
- [X] T036 [P] Sweep for leftover scaffolding: confirm the Foundational placeholder element from
      T006 no longer exists anywhere, and that no unused imports were left behind across the files
      touched in this feature. **Result**: confirmed — `AppRouter.tsx`'s `/orders` route points at
      the real `OrderList` component (no placeholder element remains); `tsc -b`/ESLint report no
      unused-import diagnostics across any touched file.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: T005 depends on T003; T006 depends on T002 — BLOCKS all user
  stories.
- **User Stories (Phase 3–9)**: All depend on Foundational (Phase 2) completion.
  - US1 (T007–T009) — the MVP slice, no dependency on US2–US7.
  - US2 (T010–T015) depends on US1's `OrderList.tsx` (T007) to attach its "Ver detalles" action
    and search box, but its service/modal work (T010–T012) is independent and can start
    immediately after Foundational.
  - US3 (T016–T020) depends on US1's `OrderList.tsx` (T007) for the "Nueva orden" entry point, but
    its service/form/modal work (T016/T017) is independent and can start immediately after
    Foundational.
  - US4 (T021–T024) similarly depends on `OrderList.tsx` (T007) for its "Editar" entry point and
    reuses US3's `OrderForm` (T017) — cannot start its `OrderForm` usage before US3's T017 lands,
    though `updateOrder` (T021) itself is independent.
  - **US5 introduces the shared `actionTarget`/`ConfirmDialog` scaffolding (T026) that US6 and US7
    both extend** — US6 (T028–T030) and US7 (T031–T034) cannot land their row actions until T026
    exists, though their service functions (`cancelOrder`/`convertOrder`) and, for US7,
    `ConvertResultModal`, are independent and can be built in parallel with US5.
- **Polish (Phase 10)**: Depends on all seven user stories being verified.

### Parallel Opportunities

- T003/T004 (types, same file) can be combined into one edit pass or done sequentially — not
  meaningfully parallelizable since they touch the same file.
- T010/T011 (US2, same file) can likewise be combined or done sequentially.
- T010/T011/T012 (US2), T016 (US3), T021 (US4), T025 (US5), T028 (US6), T031/T032 (US7) can all run
  in parallel with each other and with US1's T007 once Foundational is done — each touches a
  different file (or a shared file with no conflicting region) with no cross-dependency until
  their respective "wire into `OrderList`/`OrderForm`" tasks.

---

## Parallel Example: Right after Foundational

```bash
Task: "Build OrderList.tsx (US1)"
Task: "Implement getOrderById/getOrderByNumber in orderService.ts (US2)"
Task: "Build OrderDetailModal.tsx (US2)"
Task: "Implement createOrder in orderService.ts (US3)"
Task: "Implement updateOrder in orderService.ts (US4)"
Task: "Implement confirmOrder in orderService.ts (US5)"
Task: "Implement cancelOrder in orderService.ts (US6)"
Task: "Implement convertOrder in orderService.ts (US7)"
Task: "Build ConvertResultModal.tsx (US7)"
```

All of the above touch different files (or non-conflicting regions of `orderService.ts`) and have
no dependency on one another — only the "wire into `OrderList`" / "wire into `OrderForm`" tasks
that follow need to happen in story-priority order. `ConfirmDialog` is not listed since it already
exists from the Branches feature.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (US1: browse the list).
3. **STOP and VALIDATE**: a filterable, paginated order list reachable from the sidebar (for
   `BranchManager`/`Operator`/`SuperAdmin`) is a fully working, demonstrable slice on its own.

### Incremental Delivery

1. Setup + Foundational → types (incl. the structural validator), list call, role gating,
   navigation scaffold ready.
2. US1 (T007–T009) → MVP: list works, with status filtering from day one. Demo-able.
3. US2 (T010–T015) → detail view and order-number search added.
4. US3 (T016–T020) → creation added for both pickup types; `OrderForm` now exists for US4 to
   reuse.
5. US4 (T021–T024) → editing added, customer fixed, only reachable while Pending.
6. US5 (T025–T027) → confirm added, introducing the shared `actionTarget`/`ConfirmDialog`
   scaffolding.
7. US6 (T028–T030) → cancel added, extending that same scaffolding.
8. US7 (T031–T034) → convert added (gated to `canConvertOrders`), extending the scaffolding once
   more and introducing `ConvertResultModal`.
9. Polish (T035–T036) → final quality gate, scaffolding cleanup.

## Notes

- This is the third module (after Vehicles and Customers) where the frontend starts completely
  empty — no partial `types/order.ts` or `orderService.ts` to extend.
- `orderService.ts` grows by story (T005 → T010/T011 → T016 → T021 → T025 → T028 → T031),
  consistent with how the other four services grew, and with constitution Principle III (small,
  reversible changes).
- `OrderForm.tsx` is built once in US3 and reused unmodified (mode-aware) by US4 — same "no
  duplicated validation logic between create and edit" outcome as `CustomerForm`, with the added
  pickup-type-conditional rendering documented in research.md Decision 5.
- Unlike every prior module, there is no active/inactive toggle in this module — `ConfirmDialog` is
  reused across three one-way status transitions (confirm/cancel/convert) via one generalized
  `actionTarget` state, built up incrementally starting in US5 (research.md Decision 6).
- Only ONE action in this module is gated beyond general module access: convert (T033,
  `canConvertOrders`). Create/edit/confirm/cancel (T019/T023/T026/T029) are all available to both
  `BranchManager` and `Operator` alike, unlike Branches/Customers where every write action is
  gated — this module's gating shape is closer to Employees/Vehicles (ungated within their single
  permission tier) with exactly one narrower exception layered on top.
- No backend task exists in this feature — all eight endpoints already exist exactly as needed
  (research.md Decision 1), so there is no Vehicles-style Foundational-phase backend fix and no
  Employees-style retrofit task.
- Commit per task or small logical group, keeping each user story's slice as its own independently
  revertible commit, per constitution Principle III.
