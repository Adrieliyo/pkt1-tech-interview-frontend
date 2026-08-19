# Phase 0 Research: Employee Management Module

No external technology research was needed — the stack is fixed by the constitution
(Principle II) and no new dependency is introduced. This phase instead confirms backend facts
directly against the real controller/service/validators and records the concrete decisions needed
before implementation.

## Decision 1 — Role gate re-verified against `EmployeeController.cs`; `Operator` has zero access

**Finding** (re-checked at plan time, not assumed from the spec text): `EmployeeController` carries
a single class-level `[Authorize(Roles = Roles.BranchManager)]` — there is no per-action override,
so every action (create, list, detail, update, deactivate) requires the same role:

| Action | Route | Roles |
|---|---|---|
| Create | `POST /api/employees` | `BranchManager` |
| List | `GET /api/employees` | `BranchManager` |
| Detail | `GET /api/employees/{id}` | `BranchManager` |
| Update (incl. reactivate) | `PUT /api/employees/{id}` | `BranchManager` |
| Deactivate | `DELETE /api/employees/{id}` | `BranchManager` |

Confirmed explicitly: **`Operator` is not listed anywhere in this controller** — unlike
`BranchController`, which grants it read access. This is a deliberate backend distinction, not an
oversight to "fix" by granting Operator access here.

`SuperAdmin` gets the same access as `BranchManager` via the backend's existing role-check bypass
handler (`SuperAdminAuthorizationHandler`) — the same verified mechanism already relied on for
Shipments/Branches, not a new assumption.

## Decision 2 — Reuse `canViewEmployees(role)` as the single gate; no separate `canManageEmployees`

**Finding**: `canViewEmployees(role)` already exists in `types/auth.ts` (`BranchManager` ||
`SuperAdmin`), originally added for the driver picker in `RegisterEventModal`. Since Decision 1
confirms read and write share the *exact same* role set for this controller — unlike Branches,
where `canViewBranches` and `canManageBranches` are genuinely different sets (`Operator` reads but
can't write) — introducing a separate `canManageEmployees(role)` here would be a second function
with an identical body and no behavioral difference from the first.

**Decision**: Reuse `canViewEmployees(role)` as the single permission gate for every capability of
this module — list, detail, create, edit, deactivate. No new `canManageEmployees` function.

- **Alternatives considered**: Adding `canManageEmployees(role)` purely for naming symmetry with
  `canViewBranches`/`canManageBranches` — rejected. Unlike the Branches pair, which encodes two
  real, independently-verified authorization rules, a same-bodied `canManageEmployees` here would
  exist only to look consistent, at the cost of two functions that must be kept in sync by hand for
  no functional benefit. If the backend later splits Employee read/write permissions, add
  `canManageEmployees` at that point — not preemptively.

## Decision 3 — No `onlyActive` filter on the employee list; documented as an accepted limitation

**Finding**: `EmployeeService.GetEmployeesAsync` (backend) always applies `x.IsActive` in its
filter expression regardless of the other query parameters — there is no `onlyActive` parameter on
`GET /api/employees` at all, unlike `GET /api/branches`. `GetEmployeeByIdAsync`, by contrast, has
no active filter — it returns any employee by id, active or inactive.

**Decision**: `EmployeeList.tsx` has no active/inactive toggle (unlike `BranchList.tsx`) — there is
nothing for it to control. After a successful deactivation, the list is simply reloaded (the
employee will no longer appear, since the backend excludes it), and the UI surfaces a one-time
confirmation of what happened (e.g. a toast/message: "Empleado desactivado. Ya no aparecerá en
este listado.") so the disappearance reads as an intended result of the user's own action, not a
bug. No workaround (e.g. maintaining a client-side cache of recently-deactivated employees to fake
an "inactive view") is introduced — that would silently diverge from what the backend actually
supports and break on refresh/re-login.

- **Alternatives considered**: Fetching all pages up front and filtering client-side to
  reconstruct an "inactive" view — rejected as working around a backend constraint with a fragile,
  unbounded-fetch hack that the spec's Assumptions section explicitly rules out.

## Decision 4 — Reused vs. new UI primitives

**Finding**: Every primitive needed already exists in this project, most of it added or hardened
during the Branches feature: `Select` (project's own), `Pagination`, `ConfirmDialog`
(`components/ConfirmDialog.tsx`), `RequiredMark` (`components/RequiredMark.tsx`), `Button`,
`DropdownMenu`/`DropdownMenuContent`/`DropdownMenuItem`/`DropdownMenuTrigger`.

**Decision**: Build `EmployeeList`/`EmployeeDetailModal`/`EmployeeForm` as plain composed Tailwind
markup reusing those primitives, exactly mirroring `BranchList`/`BranchDetailModal`/`BranchForm`.
No new UI kit component, no CLI install.

## Decision 5 — Modals over routed pages for create/edit/detail

**Finding**: For Branches, the user first requested `/branches/new` and `/branches/:id/edit` as
routed pages (justified at the time by the schedule sub-form's size), then explicitly asked to
convert both to modals ("se me hace más sencillo y evito mostrar el id de la sucursal en la ruta
del navegador") once the module was working. `EmployeeForm` has 7 fields (first name, last name,
email, phone, branch, role, employee number, hire date) and no repeating sub-form like Branches'
weekly schedule — it is smaller than even the final (modal) version of `BranchForm`.

**Decision**: Build create, edit, and detail as modals from the start (`EmployeeCreateModal`,
`EmployeeEditModal`, `EmployeeDetailModal`) — no `/employees/new` or `/employees/:id/edit` routes.
This both matches the user's now-established preference and needs no size-driven exception the way
Branches briefly did before the correction.

- **Alternatives considered**: Starting with routed pages again and converting later, mirroring
  Branches' actual history — rejected as pure wasted work now that the end state is already known
  and the form is smaller than Branches' anyway.

## Decision 6 — Reactivation implemented as a one-click list action, reusing row data

**Finding**: `GET /api/employees` returns each employee's full `EmployeeDto` per row (the entity
has no lazy-loaded child collection the way `Branch.Schedule` did before that bug was fixed, so
there's no analogous "list returns an empty nested field" risk here). The data needed for a `PUT`
with `isActive: true` is already available in `EmployeeList`'s local state without an extra fetch.

**Decision**: Add a "Desactivar"/"Reactivar" row action using the same `toggleTarget` +
`ConfirmDialog` pattern as `BranchList.tsx`, calling `updateEmployee(id, toUpdateEmployeeDto({
...employee, isActive: true }))` for reactivation with no extra fetch. `toUpdateEmployeeDto`
(new, mirrors `toUpdateBranchDto`) is the single place that maps `EmployeeDto` → `UpdateEmployeeDto`,
reused by both the edit modal and this one-click action.

**Caveat specific to this module** (per spec Assumption "Reactivation without browsing"): this
one-click reactivate action is only reachable *while the deactivated employee's row is still on
screen* — e.g., immediately after deactivating them in the same session, before the list reloads
past that point. Once the list has moved on (reload, page change, filter change, or a fresh visit
to the module), that employee is no longer visible anywhere for the user to reactivate, since
`GET /api/employees` excludes them and there is no id-search UI in scope for this feature. This is
consistent with the spec's explicit, accepted limitation — not a gap this plan tries to close.

## Decision 7 — Default page size

**Finding**: `GetEmployeesAsync`'s backend default is `pageSize = 5` (same convention as
Shipments/Branches).

**Decision**: `employeeService.ts` exports `DEFAULT_PAGE_SIZE = 5`, matching the backend default —
consistent with the standard already established (and the earlier 10-vs-5 mistake already
corrected) for the other two services.
