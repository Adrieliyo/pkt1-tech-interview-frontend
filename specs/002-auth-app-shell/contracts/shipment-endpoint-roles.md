# Consumed Contract: Shipment endpoint role requirements (backend, external)

Extends `specs/001-shipment-pagination-display/contracts/shipments-endpoint.md` with the
authorization rules re-verified against `ShipmentController.cs` at plan time for this feature —
the request/response shapes documented there are unchanged.

| Endpoint | Allowed roles |
|---|---|
| `GET /api/shipment` (paginated list) | `BranchManager`, `Operator`, `WarehouseStaff` |
| `GET /api/shipment/{trackingNumber}` | `BranchManager`, `Operator`, `WarehouseStaff` |
| `POST /api/shipment` (create) | `BranchManager` only |
| `PATCH /api/shipment/{trackingNumber}/status` (update status) | `BranchManager` only |

`SuperAdmin` implicitly passes every role check (backend's custom
`SuperAdminAuthorizationHandler`), so it can use every action above too. `Driver` is authorized
for none of these — per spec Clarifications, `Driver` does not see the Shipments module in the
sidebar at all.

**Frontend responsibility**: `src/types/auth.ts`'s `canManageShipments(role)` helper (research.md
Decision 6) is the single place this table is encoded. `ShipmentList.tsx` reads it to decide
whether to render "Nuevo envío" and "Editar" — it does not re-derive role logic inline. If the
backend's role requirements change, only that helper needs updating.

**Note**: every call in `shipmentService.ts` now also needs `credentials: 'include'` (it currently
has none), since every one of these endpoints requires an authenticated session going forward —
without it, a logged-in user's session cookie won't be attached to these requests and every call
will 401 despite a valid login.
