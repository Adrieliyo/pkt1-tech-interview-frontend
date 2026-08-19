# Phase 1 Data Model: Branch Management Module

## New types (`src/types/branch.ts`)

### BranchType (string literal union, mirrors backend `BranchType` enum — string-serialized)

```ts
type BranchType = "Headquarters" | "Hub" | "SalesPoint" | "PickupPoint";
```

`BRANCH_TYPE_LABEL: Record<BranchType, string>` — Spanish display labels (e.g. "Sede central",
"Centro de distribución", "Punto de venta", "Punto de recolección"), same pattern as
`SHIPMENT_STATUS_LABEL`.

### ScheduleDay (string literal union, mirrors backend `ScheduleDay` enum — string-serialized)

```ts
type ScheduleDay =
  | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
```

`SCHEDULE_DAY_ORDER: ScheduleDay[]` — the canonical Monday→Sunday order, used everywhere a
schedule is iterated/rendered/initialized so day order is never accidentally backend-array-order
dependent. `SCHEDULE_DAY_LABEL: Record<ScheduleDay, string>` — Spanish day names.

### ScheduleEntryDto (mirrors backend `ScheduleEntryDto.cs` — API response shape)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | Schedule entry's own id |
| `dayOfWeek` | `ScheduleDay` | |
| `isClosed` | `boolean` | |
| `opensAt` | `string \| null` | `"HH:mm:ss"`-style time string when not closed |
| `closesAt` | `string \| null` | Same format |

### ScheduleEntryInputDto (mirrors backend `ScheduleEntryInputDto.cs` — create/update request shape)

| Field | Type | Notes |
|---|---|---|
| `dayOfWeek` | `ScheduleDay \| null` | Nullable to mirror backend's "omitted vs explicit" distinction; UI always sets it before submit |
| `isClosed` | `boolean` | |
| `opensAt` | `string \| null` | Required (non-null) when `isClosed` is `false` |
| `closesAt` | `string \| null` | Required (non-null) when `isClosed` is `false` |

### BranchDto (mirrors backend `BranchDto.cs`)

| Field | Type | Notes |
|---|---|---|
| `id` | `number` | |
| `name` | `string` | |
| `type` | `BranchType` | |
| `address` | `string` | |
| `city` | `string` | |
| `state` | `string` | Free text |
| `zipCode` | `string` | |
| `latitude` | `number \| null` | Optional, range -90..90 |
| `longitude` | `number \| null` | Optional, range -180..180 |
| `phone` | `string \| null` | Optional |
| `isActive` | `boolean` | |
| `createdAt` | `string` | ISO date |
| `schedule` | `ScheduleEntryDto[]` | Always exactly 7 entries |

### CreateBranchDto / UpdateBranchDto (mirror backend `CreateBranchDto.cs` / `UpdateBranchDto.cs`)

Same fields as `BranchDto` minus `id`/`createdAt`, with `schedule: ScheduleEntryInputDto[]`
instead of `ScheduleEntryDto[]`. `UpdateBranchDto` additionally includes `isActive: boolean`
(absent from `CreateBranchDto` — a new branch is always created active).

## Client-side validation (`types/branch.ts`)

`validateWeeklySchedule(schedule: ScheduleEntryInputDto[]): WeeklyScheduleValidationResult`
mirroring research.md Decision 3:

```ts
interface WeeklyScheduleValidationResult {
  isValid: boolean;
  formError: string | null;              // e.g. "missing/duplicate day" — not tied to one row
  entryErrors: Partial<Record<ScheduleDay, string>>; // per-day message, e.g. "closing time must be after opening time"
}
```

## UI state model

### `BranchList` (page)

| State | Type | Purpose |
|---|---|---|
| `branches` | `BranchDto[]` | Current page's rows (full DTOs, including schedule — reused by the reactivate shortcut, research.md Decision 6) |
| `page` / `totalCount` | `number` | Drives `Pagination`, same pattern as `ShipmentList` |
| `onlyActive` | `boolean` | Status filter (default `true`) |
| `typeFilter` | `BranchType \| "all"` | Type filter |
| `detailBranch` | `BranchDto \| null` | Branch currently shown in `BranchDetailModal` |
| `confirmAction` | `{ branch: BranchDto; kind: "deactivate" \| "reactivate" } \| null` | Drives `ConfirmDialog` |

### `BranchForm` (shared by create/edit)

| State | Type | Purpose |
|---|---|---|
| Base fields | `string`/`number \| null` per field | One controlled input per `CreateBranchDto`/`UpdateBranchDto` field (minus schedule) |
| `schedule` | `ScheduleEntryInputDto[]` | Always 7 entries, initialized via a `buildEmptyWeeklySchedule()` helper (create) or from the fetched branch's `schedule` mapped down to input shape (edit) |
| `validation` | `WeeklyScheduleValidationResult` | Recomputed on change, drives inline errors |
| `isSaving` / `error` | — | Submit lifecycle, same shape as every other form in this app |

## Relationships

```text
Branch (1) ──── (exactly 7) WeeklyScheduleEntry
```

A `WeeklyScheduleEntry` has no independent identity outside its parent branch's schedule — it is
always created, read, and replaced as part of its owning `Branch`'s own create/update action
(research.md Decision 2). No entity in this feature is shared with or referenced by Shipments;
this is a self-contained module, matching the spec's stated scope boundary.
