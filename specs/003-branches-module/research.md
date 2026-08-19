# Phase 0 Research: Branch Management Module

No external technology research was needed — the stack is fixed by the constitution
(Principle II) and no new dependency is introduced. This phase instead confirms backend facts
directly against the real controller/validators/entities and records the concrete decisions
needed before implementation.

## Decision 1 — Role gate re-verified against `BranchController.cs`

**Finding** (re-checked at plan time, not assumed from the spec text): the controller's
`[Authorize]` attributes are exactly as documented:

| Action | Route | Roles |
|---|---|---|
| Create | `POST /api/branches` | `BranchManager` |
| List | `GET /api/branches` | `BranchManager`, `Operator` |
| Detail | `GET /api/branches/{id}` | `BranchManager`, `Operator` |
| Update (incl. reactivate) | `PUT /api/branches/{id}` | `BranchManager` |
| Deactivate | `DELETE /api/branches/{id}` | `BranchManager` |

**Decision**: Add two frontend helpers to `types/auth.ts`, following the exact pattern already
used for `canManageShipments`/`canViewEmployees`:

```ts
export function canViewBranches(role: Role): boolean {
  return role === "BranchManager" || role === "Operator" || role === "SuperAdmin";
}

export function canManageBranches(role: Role): boolean {
  return role === "BranchManager" || role === "SuperAdmin";
}
```

`SuperAdmin` is included in both per the backend's existing role-check bypass handler (already
documented and relied upon for Shipments/Employees) — not a new assumption, the same verified
mechanism.

- **Alternatives considered**: Reusing `canManageShipments` directly since it happens to have the
  same role set today — rejected, same reasoning as `canViewEmployees`: these are coincidentally
  identical today but represent different backend authorization rules on different controllers
  that could diverge independently later. A dedicated name keeps the mirror 1:1 with its backend
  source of truth.

## Decision 2 — No dedicated schedule endpoint; schedule always travels with create/update

**Finding**: `BranchController` has no `PATCH /api/branches/{id}/schedule` or similar — `Schedule`
is a required field on both `CreateBranchDto` and `UpdateBranchDto` (a `List<ScheduleEntryInputDto>`
of exactly 7 items), validated by `CreateBranchDtoValidator`/`UpdateBranchDtoValidator` +
`ScheduleEntryInputDtoValidator`.

**Decision**: Build one shared `WeeklyScheduleField` component (`features/branches/`) consuming
and producing `ScheduleEntryInputDto[]`, used identically by the create and edit flows via a
shared `BranchForm` component. There is no independent "assign schedule" UI action — confirms the
spec's Assumption is accurate and nothing further needs resolving here.

## Decision 3 — Client-side schedule validation mirrors the backend exactly

**Finding**: `ScheduleEntryInputDtoValidator` rules, confirmed at plan time:
- `DayOfWeek` required and must be a valid `ScheduleDay`.
- If `IsClosed` is false: `OpensAt` and `ClosesAt` are both required, and `OpensAt` must be
  strictly before `ClosesAt`.
- If `IsClosed` is true: `OpensAt` and `ClosesAt` must both be absent.
- `CreateBranchDtoValidator`/`UpdateBranchDtoValidator` additionally require the schedule array to
  have exactly 7 entries with no duplicate `DayOfWeek` values.

**Decision**: Implement `validateWeeklySchedule(schedule: ScheduleEntryInputDto[])` in
`types/branch.ts`, returning per-day error messages plus a top-level error (missing/duplicate
days), and call it client-side before submit in `BranchForm` to give immediate feedback (spec
SC-002). This is **UX-only** — the actual submit still goes through the real validator server-side
and any 400 response is surfaced via the existing `getErrorMessage`/`ApiError` pattern already
used everywhere else; the client check is not treated as a replacement for server validation.

- **Alternatives considered**: Skipping client-side validation and relying solely on the server's
  400 response — rejected, would violate spec SC-002 ("blocked... before submission succeeds")
  and gives a worse experience for a 7-row form where server-only feedback would be hard to trace
  back to the specific offending day.

## Decision 4 — Reused vs. new UI primitives

**Finding**: Every primitive needed already exists in this project:
`Card`/`CardHeader`/`CardTitle`/`CardDescription`/`CardContent`, `Input`, `Label`, `Button`,
project's own `Select` (native-styled, not shadcn's — see feature 001's later revision),
`DropdownMenu`/`DropdownMenuContent`/`DropdownMenuItem`/`DropdownMenuTrigger`, `Pagination`. None
of these need extending for Branches; the schedule table and detail view are plain composed HTML
+ Tailwind, matching how `ShipmentEventsModal`'s event list is built (no new UI kit component).

**Decision**: Build `WeeklyScheduleField` and `BranchDetailModal`'s schedule display as plain
composed markup (a small table/list of 7 rows), not a new shadcn component. No CLI install needed
for this feature.

- **Alternatives considered**: Adding shadcn's `table` component for a nicer schedule grid —
  rejected as unjustified for a fixed 7-row form; plain Tailwind-styled rows (same approach as the
  existing shipment table) are sufficient and keep this feature dependency-free.

## Decision 5 — Modal vs. dedicated page for create/edit

**Finding**: Shipments' create/edit flows use small modals (`ShipmentCreateModal`,
`ShipEditModal`) because each has 1–2 fields. Branches' create/edit form has 8 base fields
(name, type, address, city, state, zip, phone, coordinates) **plus** 7 schedule rows (up to 3
controls each) — roughly 25+ interactive controls at once.

**Decision**: Use **dedicated routed pages** (`/branches/new`, `/branches/:id/edit`) instead of
modals, per the explicit requirement in the plan's input to decide this. A modal that size would
either need internal scrolling that hides context (poor for a form this dense) or grow to
near-fullscreen anyway, at which point a real page with the app's normal layout (sidebar still
visible, browser back button works, URL is bookmarkable/shareable, no nested-scroll-region
scrolling) is strictly better UX for no extra cost — React Router already handles routed pages
throughout this app, so this isn't a new pattern, just a different choice of container than
Shipments made for its much smaller forms.

- **Alternatives considered**:
  - *A large modal (like `RegisterEventModal`, which already has ~7 fields)* — rejected; that
    modal is already near the upper comfortable bound at 7 fields with no repeating row group,
    while Branches has 8 fields *plus* a 7-row repeating sub-form — meaningfully larger.
  - *A multi-step wizard (details step, then schedule step)* — rejected as unnecessary complexity
    for a single logical action; the backend treats it as one atomic submission (one `POST`/`PUT`
    call with everything), and splitting it into steps would only add state-management surface
    without a corresponding backend benefit (no partial-save capability exists).

## Decision 6 — Reactivation implemented as a one-click list action, not routed through edit

**Finding**: Spec FR-010 requires reactivation to "not require re-entering data that hasn't
changed." `GET /api/branches` already returns each branch's full `BranchDto` **including its
complete schedule** (confirmed against `BranchDto.cs` — `Schedule` is always populated, not
lazy/omitted in the list response), so the data needed for a `PUT` with `isActive: true` is
already available in `BranchList`'s local state without an extra fetch.

**Decision**: Add a "Reactivar" action directly in each inactive branch's row menu that calls
`updateBranch(id, { ...mapped-from-existing-BranchDto, isActive: true })` immediately (behind a
lightweight `ConfirmDialog`, since it's a real state change, but with **no form navigation** and
**no re-entry of unchanged fields**) — this satisfies FR-010 more literally than sending the user
through `BranchEditPage` and asking them to toggle a checkbox and re-save. The same mapping helper
(`BranchDto` → `UpdateBranchDto`) is reused by `BranchEditPage` when the user makes an actual edit,
so there is exactly one place that performs this shape conversion.

- **Alternatives considered**: Only allowing reactivation via `BranchEditPage` (toggle
  "active" there) — rejected as a weaker reading of FR-010's explicit "must not require
  re-entering data" requirement, given the one-click alternative is available for free from data
  already on screen.

## Decision 7 — Default page size

**Finding**: `GetBranches`'s backend default is `pageSize = 5` (same convention as Shipments'
`pageSize = 5` default, which this frontend already standardized on via `DEFAULT_PAGE_SIZE` in
`shipmentService.ts` after the earlier 10-vs-5 correction).

**Decision**: `branchService.ts` exports its own `DEFAULT_PAGE_SIZE = 5`, matching the backend
default exactly — not copying the frontend's `10` mistake from earlier in this project's history.
