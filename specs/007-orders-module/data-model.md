# Phase 1 Data Model: Order Management Module

## New types (`src/types/order.ts`)

### OrderStatus / ServiceType / PickupType (string literal unions, mirror backend enums — string-serialized)

```ts
type OrderStatus = "Pending" | "Confirmed" | "Converted" | "Cancelled";
type ServiceType = "Standard" | "Express" | "Economy";
type PickupType = "HomePickup" | "DropOff";
```

`ORDER_STATUS_LABEL`/`ORDER_STATUS_OPTIONS`, `SERVICE_TYPE_LABEL`/`SERVICE_TYPE_OPTIONS`,
`PICKUP_TYPE_LABEL`/`PICKUP_TYPE_OPTIONS` — Spanish display labels, same pattern as
`CUSTOMER_TYPE_LABEL`/`VEHICLE_TYPE_LABEL`.

### OrderDto (mirrors backend `OrderDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | |
| `orderNumber` | `string` | `ORD-YYYYMMDD-XXXX`, system-generated, immutable |
| `customerId` | `number` | Fixed for the life of the record |
| `originBranchId` | `number \| null` | Populated only when `pickupType === "DropOff"` |
| `status` | `OrderStatus` | Drives which actions are legal (data-model "State transitions" below) |
| `serviceType` | `ServiceType` | |
| `pickupType` | `PickupType` | |
| `pickupAddress` | `string \| null` | Populated only when `pickupType === "HomePickup"` |
| `pickupScheduledAt` | `string \| null` | ISO `DateTime`; populated only when `pickupType === "HomePickup"` |
| `recipientName` | `string` | |
| `recipientPhone` | `string` | |
| `recipientAddress` | `string` | |
| `recipientCity` | `string` | |
| `recipientState` | `string` | Free text |
| `recipientZipCode` | `string` | |
| `declaredWeightKg` | `number` | `> 0` |
| `declaredWidthCm` | `number` | `> 0` |
| `declaredHeightCm` | `number` | `> 0` |
| `declaredLengthCm` | `number` | `> 0` |
| `quotedPrice` | `number` | `>= 0` |
| `notes` | `string \| null` | Optional |
| `createdAt` | `string` | ISO date |
| `updatedAt` | `string \| null` | `null` until the first `PUT`/confirm/cancel/convert |

### CreateOrderDto (mirrors backend `CreateOrderDto.cs`)

`customerId` (required) plus every field below `status`/`orderNumber` from `OrderDto` above
except those two (system-assigned) — `originBranchId`, `serviceType`, `pickupType`,
`pickupAddress`, `pickupScheduledAt`, `recipientName`, `recipientPhone`, `recipientAddress`,
`recipientCity`, `recipientState`, `recipientZipCode`, `declaredWeightKg`, `declaredWidthCm`,
`declaredHeightCm`, `declaredLengthCm`, `quotedPrice`, `notes`.

### UpdateOrderDto (mirrors backend `UpdateOrderDto.cs`)

Identical to `CreateOrderDto` **minus `customerId`** — ownership is fixed at creation and never
sent on update (data-model.md Decision carried from plan.md: `CustomerId` is create-only).

### ConvertOrderResultDto (mirrors backend `ConvertOrderResultDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `shipmentId` | `number` | The newly created Shipment's id |
| `trackingNumber` | `string` | `TRK-YYYYMMDD-XXXX` — shown to the user as confirmation (spec SC-006) |

### validateOrderForm (structural client-side validator — research.md Decision 3)

```ts
interface OrderFormValues {
  customerId: number | null; // ignored by the validator in edit mode
  originBranchId: number | null;
  serviceType: ServiceType | null;
  pickupType: PickupType | null;
  pickupAddress: string;
  pickupScheduledAt: string; // datetime-local input value
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  recipientCity: string;
  recipientState: string;
  recipientZipCode: string;
  declaredWeightKg: string;
  declaredWidthCm: string;
  declaredHeightCm: string;
  declaredLengthCm: string;
  quotedPrice: string;
  notes: string;
}

function validateOrderForm(values: OrderFormValues): string[] {
  // required fields, numeric ranges (> 0 for dimensions/weight, >= 0 for price), and the
  // HomePickup/DropOff conditional block (mutual exclusivity + future-date check), mirroring
  // CreateOrderDtoValidator.cs / UpdateOrderDtoValidator.cs exactly. Returns a flat list of
  // human-readable messages; empty array means the form is submittable.
}
```

Called by `OrderForm` before submit for immediate feedback (spec SC-002), same precedent as
`validateGovernmentId`/`validateTaxId` in Customers and `validateWeeklySchedule` in Branches.
Uniqueness/existence checks against Customer/Branch are never pre-empted client-side — they surface
via the existing `ApiError` pattern unchanged.

## State transitions

```text
Pending ──confirm──> Confirmed ──convert──> Converted   (terminal)
   │
   └──cancel──> Cancelled                                (terminal)
```

| From | Action | To | Who | Guard |
|---|---|---|---|---|
| `Pending` | edit (`PUT`) | `Pending` (unchanged) | `canAccessOrders` | Only legal from `Pending`; re-validates the full structural ruleset |
| `Pending` | confirm | `Confirmed` | `canAccessOrders` | Only legal from `Pending` |
| `Pending` | cancel | `Cancelled` | `canAccessOrders` | Only legal from `Pending`; not idempotent from any other status (research.md Decision 7) |
| `Confirmed` | convert | `Converted` | `canConvertOrders` (narrower) | Only legal from `Confirmed`; atomically creates a Shipment + ShipmentEvent |
| `Converted` | — | — | — | Terminal — no action available |
| `Cancelled` | — | — | — | Terminal — no action available |

`OrderList`'s per-row action menu derives which of edit/confirm/cancel/convert to render solely
from `{ status, session.role }` — never all four at once, and never an action the current status
doesn't support, matching spec FR-008/FR-010/FR-012/FR-015 and Edge Cases.

## UI state model

### `OrderList` (page)

| State | Type | Purpose |
|---|---|---|
| `orders` | `OrderDto[]` | Current page's rows |
| `page` / `totalCount` | `number` | Drives `Pagination` |
| `statusFilter` | `OrderStatus \| "all"` | Status filter (research.md Decision 11 — no customer filter UI in this feature) |
| `orderNumberQuery` | `string` | Order-number search box value (research.md Decision 10) |
| `detailOrder` | `OrderDto \| null` | Order currently shown in `OrderDetailModal` (from a row, or from a number search) |
| `editOrder` | `OrderDto \| null` | Order currently shown in `OrderEditModal` |
| `isCreateModalOpen` | `boolean` | Drives `OrderCreateModal` |
| `actionTarget` | `{ order: OrderDto; action: "confirm" \| "cancel" \| "convert" } \| null` | Drives the shared `ConfirmDialog` (research.md Decision 6) |
| `convertResult` | `ConvertOrderResultDto \| null` | Drives `ConvertResultModal` after a successful convert |

### `OrderForm` (shared by create/edit, research.md Decision 5)

| State | Type | Purpose |
|---|---|---|
| `customerId` | `number \| null` | User-selectable in create mode only; fixed label sourced from the edited order in edit mode |
| `pickupType` | `PickupType \| null` | Toggles which conditional field group is shown/required |
| HomePickup fields | `string` | `pickupAddress`, `pickupScheduledAt` — only rendered/required when `pickupType === "HomePickup"` |
| DropOff field | `number \| null` | `originBranchId`, via a branch `Select` (Decision 4) — only rendered/required when `pickupType === "DropOff"` |
| Shared fields | `string` per field | One controlled input per `OrderDto` field common to both pickup types |
| `isSaving` / `error` | — | Submit lifecycle, same shape as the other four forms |

## Relationships

```text
Order (many) ──── (1) Customer          [customerId — fixed at creation, never editable]
Order (many) ──── (0..1) Branch         [originBranchId — only when pickupType === "DropOff"]
Order (1) ──convert──> (1) Shipment     [not modeled in this feature's types — only the resulting
                                          ConvertOrderResultDto is surfaced, per spec scope boundary]
```

`types/order.ts` reads `CustomerDto`-shaped data only through the existing `customerService.ts`
(for the create-mode selector) and `BranchDto`-shaped data only through the existing
`branchService.ts` (for the conditional origin-branch selector) — it does not import or redefine
either module's types beyond what's needed for those two `Select`s' `id`/display-label pairs.
