# Phase 1 Data Model: Shipment List Pagination Display

No new entities or persisted state are introduced. This feature only reads existing shapes
already defined in `src/types/shipment.ts` and adds one piece of transient UI state to
`ShipmentList`'s in-memory model.

## Existing entities (unchanged)

### Shipment (`ShipmentDto`)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | Row key for the table |
| `trackingNumber` | `string` | Displayed as "Guía"; also the lookup key for search |
| `recipient` | `string` | Displayed as "Destinatario" |
| `status` | `ShipmentStatus` (`0`\|`1`\|`2`\|`3`) | Displayed via `shipmentStatusLabel` map |
| `createdAt` | `string` (ISO date) | Displayed as "Fecha creación" |
| `deliveredAt` | `string \| null` (optional) | Not rendered in the list view |

### PagedResult\<Shipment\>

| Field | Type | Notes |
|---|---|---|
| `items` | `ShipmentDto[]` | The current page's records |
| `page` | `number` | Echoed back from the backend (`X-Page` header) |
| `pageSize` | `number` | Echoed back from the backend (`X-Page-Size` header) |
| `totalCount` | `number` | Total matching records for the active filter (`X-Total-Count` header) — drives `totalPages` |

## UI state model (`ShipmentList` component)

| State | Type | Owned by | Purpose |
|---|---|---|---|
| `shipments` | `ShipmentDto[]` | `ShipmentList` | Rows for the current page (or single search result) |
| `page` | `number` | `ShipmentList` | 1-based current page; source of truth for what to request next |
| `totalCount` | `number` | `ShipmentList` | Drives `totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))` |
| `statusFilter` | `ShipmentStatus \| "all"` | `ShipmentList` | Narrows the paginated request; resets `page` on change (FR-006) |
| `trackingSearch` / `debouncedSearch` | `string` | `ShipmentList` | Drives the single-result search path, independent of `statusFilter` (FR-007) |

**New rule (this feature, closes FR-008)**: after each successful page load, if the requested
page number exceeds the freshly computed `totalPages` and is not already `1`, `page` MUST be
reset to `1`. This is a derived-state correction, not a new persisted field — no schema change.

## State transitions relevant to this feature

```text
[idle] --user clicks Siguiente/Anterior--> [page changes] --load effect fires--> [shipments/totalCount updated]
[idle] --user changes status filter--> [statusFilter + page=1 change] --load effect fires--> [shipments/totalCount updated]
[idle] --user types search (debounced)--> [debouncedSearch + page=1 change] --search effect fires--> [shipments=[match] or [], totalCount=1 or 0]
[any load] --response totalCount shrinks below requested page--> [page reset to 1] --load effect re-fires for page 1--> [shipments/totalCount updated]
```

No entity is created, updated, or deleted by this feature — it is read-only navigation over
data owned by the backend.
