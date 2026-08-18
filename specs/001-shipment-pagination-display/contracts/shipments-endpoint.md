# Consumed Contract: `GET /api/shipment` (backend, external)

This project does not expose its own API — it consumes ShipmentTracker's backend. This document
records the contract this feature relies on, so a future backend or frontend change that breaks
it is easy to spot. It reflects the backend controller as shared by the user in a prior session.

## Request

```
GET {VITE_API_BASE_URL}/shipment?status={0-3}&page={1-based int}&pageSize={int, capped at 50 server-side}
```

- `status` — optional; omitted to fetch all statuses.
- `page` — 1-based, defaults to 1 server-side; this feature always sends it explicitly.
- `pageSize` — this feature always sends `5` (FR-009), matching the backend's own default of 5.
  The frontend still sends it explicitly (via `DEFAULT_PAGE_SIZE` in `shipmentService.ts`) rather
  than omitting it, so the two stay in sync even if the backend's default ever changes.

## Response

- **Body**: `ShipmentDto[]` — a plain JSON array of the current page's items, **not** wrapped in
  an envelope object. (`{ items: [...] }` or similar would be a contract change requiring a
  frontend update.)
- **Headers** (pagination metadata):
  | Header | Meaning | Used by frontend? |
  |---|---|---|
  | `X-Total-Count` | Total matching records across all pages | Yes — drives `totalPages` |
  | `X-Page` | Echo of the requested page | Yes — used as a fallback if present |
  | `X-Page-Size` | Echo of the effective page size (server may clamp) | Yes — used as a fallback if present |
  | `X-Total-Pages` | Server-computed total pages | Not currently read; the frontend recomputes it from `X-Total-Count` / its own `PAGE_SIZE` instead, to stay correct even if the two page sizes ever diverge |

## Related, single-record lookup (unchanged by this feature)

```
GET {VITE_API_BASE_URL}/shipment/{trackingNumber}
```

Returns a single `ShipmentDto`, or a 404 the frontend treats as "no match" for the search flow
(FR-007). No pagination headers apply to this endpoint.

## Frontend responsibility if this contract changes

`src/services/shipmentService.ts` (`getShipments`) is the single place that parses this
response. If the backend ever moves pagination metadata into the JSON body (as it briefly did
during development, prompting a prior fix), that function — and only that function — needs to
change; `ShipmentList.tsx` and `Pagination.tsx` are insulated from this detail via the
`PagedResult<ShipmentDto>` type.
