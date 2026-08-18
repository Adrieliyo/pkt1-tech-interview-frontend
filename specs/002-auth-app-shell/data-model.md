# Phase 1 Data Model: Authenticated App Shell

## New types (`src/types/auth.ts`)

### UserSessionDto (mirrors backend `UserSessionDto` exactly)

| Field | Type | Notes |
|---|---|---|
| `userId` | `string` | Identity user id |
| `email` | `string` | Always present |
| `employeeId` | `number \| null` | `null` for `SuperAdmin` |
| `fullName` | `string \| null` | `null` for `SuperAdmin`; drives home-screen greeting fallback (spec FR-005) |
| `role` | `Role` (string literal union, see below) | Single role per account |
| `branchId` | `number \| null` | `null` for `SuperAdmin`; shown in sidebar identity block when present |

### Role (string literal union, mirrors backend `Roles` constants)

```ts
type Role = "BranchManager" | "Operator" | "Driver" | "WarehouseStaff" | "SuperAdmin";
```

### LoginDto (request body, mirrors backend `LoginDto`)

| Field | Type |
|---|---|
| `email` | `string` |
| `password` | `string` |

### Sidebar module reference model

| Field | Type | Notes |
|---|---|---|
| `id` | `ModuleId` (string literal union: `"shipments" \| "branches" \| "customers" \| "employees" \| "orders" \| "vehicles"`) | |
| `label` | `string` | Display name |
| `href` | `string \| null` | Route path for `"shipments"`; `null` for the 5 not-yet-built modules (non-functional per FR-009) |

`SIDEBAR_MODULES_BY_ROLE: Record<Role, ModuleId[]>` — static map encoding Decision 5 from
`research.md`. Not persisted; not fetched; a compile-time constant.

`canManageShipments(role: Role): boolean` — returns `true` only for `"BranchManager"`, per
Decision 6.

## Session state (`SessionContext`, not a DTO but part of the app's runtime model)

| Field | Type | Notes |
|---|---|---|
| `session` | `UserSessionDto \| null` | `null` before login / after logout / after expiry |
| `isLoading` | `boolean` | `true` only during the initial `GET /api/auth/me` boot check |

Transitions:

```text
[isLoading=true, session=null]
  --GET /api/auth/me succeeds--> [isLoading=false, session=<dto>]
  --GET /api/auth/me fails (401)--> [isLoading=false, session=null]

[session=<dto>] --login() not applicable (already authed)--
[session=null] --login(email,password) succeeds--> [session=<dto>]
[session=<dto>] --logout() or any service call gets 401--> [session=null]
```

## Existing entities (unchanged by this feature)

- **Shipment / ShipmentDto** (`src/types/shipment.ts`): unchanged — `id`, `trackingNumber`,
  `recipient`, `status`, `createdAt`, `deliveredAt`. This feature does not add fields (spec
  Assumptions, FR-014); it only changes which actions render around the same data.
- **PagedResult\<T\>**: unchanged, still used by `shipmentService.getShipments`.

No entity in this feature is created, updated, or deleted by the frontend itself — `login`/
`logout` mutate server-side session state via the existing `AuthController`, and the frontend only
mirrors that state locally in `SessionContext`.
