# HTTP Contract: Orders API (frontend-facing)

Verified directly against the real backend (`OrderController.cs`,
`CreateOrderDtoValidator.cs`/`UpdateOrderDtoValidator.cs`) at plan time, not assumed. List
pagination reuses the same header contract already consumed by `getBranches`/`getCustomers`.

## `POST /api/orders`

- **Auth**: `BranchManager`, `Operator` (class-level)
- **Body**: `CreateOrderDto`
- **201 Created**: `OrderDto` (`status: "Pending"`, system-generated `orderNumber`)
- **400 Bad Request**: missing/empty required field, invalid `serviceType`/`pickupType`,
  non-positive dimension/weight, negative `quotedPrice`, HomePickup/DropOff field-consistency
  violation, nonexistent/inactive Customer, nonexistent/inactive origin Branch. Body:

  ```json
  { "errors": [ { "property": "CustomerId", "message": "..." } ] }
  ```

## `GET /api/orders`

- **Auth**: `BranchManager`, `Operator` (class-level)
- Paginated — same header contract as `GET /api/branches`, `GET /api/employees`,
  `GET /api/customers`.

| Param | Type | Default | Rules |
|---|---|---|---|
| `customerId` | `int` | — (no filter) | Optional; not wired into `OrderList`'s UI in this feature (research.md Decision 11) |
| `status` | `OrderStatus` (enum name) | — (no filter) | Optional; wired into `OrderList`'s status `Select` |
| `orderNumberContains` | `string` | — (no filter) | Optional; case-insensitive substring match on `OrderNumber` (added post-launch, research.md Decision 10 — supersedes the original exact-match-only search via `GET /api/orders/number/{orderNumber}`) |
| `page` | `int` | `1` | `>= 1` |
| `pageSize` | `int` | `5` | `>= 1`; `> 50` is clamped to `50` (never rejected) |

- **200 OK**: `OrderDto[]`, ordered by `createdAt` descending. Headers `X-Total-Count`, `X-Page`,
  `X-Page-Size`, `X-Total-Pages`.

## `GET /api/orders/{id}`

- **Auth**: `BranchManager`, `Operator` (class-level)
- **200 OK**: `OrderDto`, any status.
- **404 Not Found**: `{ "message": "No order was found with id '{id}'." }`

## `GET /api/orders/number/{orderNumber}`

- **Auth**: `BranchManager`, `Operator` (class-level)
- **200 OK**: `OrderDto`, same shape as by-id. Powers `OrderList`'s order-number search
  (research.md Decision 10).
- **404 Not Found**: `{ "message": "No order was found with number '{orderNumber}'." }`

## `PUT /api/orders/{id}`

- **Auth**: `BranchManager`, `Operator` (class-level)
- **Body**: `UpdateOrderDto` (no `customerId`)
- **200 OK**: updated `OrderDto`.
- **404 Not Found**: same shape as `GET /api/orders/{id}`.
- **400 Bad Request** (structural): same rules as `POST`. Body shape `{ errors: [...] }`.
- **400 Bad Request** (status guard): the order is not `Pending`. Body:
  `{ "message": "Only pending orders can be edited." }` — `OrderList` must not expose the edit
  action for a non-`Pending` row, so this is a stale-row race, not a normal-path outcome.

## `POST /api/orders/{id}/confirm`

- **Auth**: `BranchManager`, `Operator` (class-level)
- **200 OK**: updated `OrderDto` (`status: "Confirmed"`).
- **404 Not Found**: same shape as `GET /api/orders/{id}`.
- **400 Bad Request**: the order is not `Pending`. Body:
  `{ "message": "Only pending orders can be confirmed." }`

## `DELETE /api/orders/{id}`

- **Auth**: `BranchManager`, `Operator` (class-level)
- **Effect**: cancels the order — `status = Cancelled`. The row is never removed.
- **204 No Content**: success.
- **404 Not Found**: same shape as `GET /api/orders/{id}`.
- **400 Bad Request**: the order is not `Pending`. Body:
  `{ "message": "Only pending orders can be cancelled." }`
- **Not idempotent** from a non-`Pending` state, unlike every other module's `DELETE` — repeating
  it against an already-`Cancelled` order also returns `400` (research.md Decision 7).

## `POST /api/orders/{id}/convert`

- **Auth**: `BranchManager` only (action-level — narrower than the rest of the controller)
- **200 OK**: `ConvertOrderResultDto`:

  ```json
  { "shipmentId": 6, "trackingNumber": "TRK-20260817-0001" }
  ```

- **404 Not Found**: same shape as `GET /api/orders/{id}`.
- **400 Bad Request**: the order is not `Confirmed`. Body:
  `{ "message": "Only confirmed orders can be converted to a shipment." }`
- On success: a new `Shipment` (`status: Collected`, `orderId` set) and its first `ShipmentEvent`
  are created, and the order's status becomes `Converted` — one atomic write. `ConvertResultModal`
  shows `trackingNumber` as the user-facing confirmation (spec SC-006); no navigation to the
  Shipments module is built in this feature.

## JSON format notes

- `status`, `serviceType`, `pickupType` are sent/received as the enum's **name** (e.g.
  `"Express"`, `"HomePickup"`, `"Pending"`), same convention as every other typed field in this
  system.
- `pickupScheduledAt` is a full `DateTime` (ISO 8601, e.g. `"2026-08-20T09:00:00Z"`), not a
  date-only value — `OrderForm`'s HomePickup field must use a datetime input, not a date input.
- `quotedPrice`/`declaredWeightKg`/`declaredWidthCm`/`declaredHeightCm`/`declaredLengthCm` are
  plain decimal numbers with no unit/currency embedded in the JSON.

## Error shape reused unchanged

Both failure categories already have a home in the existing frontend error handling:
- Structural/business `{ errors: [...] }` (400 from `POST`/`PUT`) → existing `ApiError` parsing in
  `apiClient.ts`, same as every other module's create/update.
- Single-message `{ message: "..." }` (404, and the status-guard 400s on `PUT`/confirm/
  cancel/convert) → same `ApiError` path already used for every other module's 404s; no new error
  shape or parsing branch is introduced by this feature.
