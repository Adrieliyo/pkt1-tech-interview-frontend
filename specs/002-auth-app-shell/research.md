# Phase 0 Research: Authenticated App Shell

## Decision 1 — CORS credentials gap: RESOLVED (backend, 2026-08-18)

**Finding (original, at plan time)**: `ShipmentTracker.Web/Program.cs`'s `"AllowReactApp"` CORS
policy did **not** call `.AllowCredentials()`:

```csharp
policy.WithOrigins("http://localhost:3000", "http://localhost:5173")
      .AllowAnyHeader()
      .AllowAnyMethod()
      .WithExposedHeaders("X-Total-Count", "X-Page", "X-Page-Size", "X-Total-Pages");
```

**Decision (original)**: Implement the frontend correctly regardless (every auth-aware `fetch`
call uses `credentials: 'include'`), and treat the missing `.AllowCredentials()` as an **external
blocker** — not something this plan's tasks fix by editing the backend repo.

**Update — resolved**: `.AllowCredentials()` was added to the policy (backend repo,
`ShipmentTracker.Web/Program.cs`) at the user's explicit request, after `/speckit-implement`
completed the frontend side. `dotnet build` on `ShipmentTracker.Web` confirmed 0 errors. This
blocker is closed — see Decision 8 below for a second, related cookie-attribute issue discovered
immediately after while verifying the fix live, which also had to be resolved before login
actually worked end-to-end.

```csharp
policy.WithOrigins("http://localhost:3000", "http://localhost:5173")
      .AllowAnyHeader()
      .AllowAnyMethod()
      .AllowCredentials()
      .WithExposedHeaders("X-Total-Count", "X-Page", "X-Page-Size", "X-Total-Pages");
```

**Operational note**: the backend process must be **restarted** (not hot-reloaded) for a
`Program.cs` startup-configuration change like this to take effect.
- **Alternatives considered**: Editing the backend's `Program.cs` as part of this task — rejected,
  out of scope for this repo/feature and not requested; the user explicitly asked this be flagged
  as a dependency, not silently patched.

## Decision 2 — Session state management: React Context + a thin hook

**Decision**: A single `SessionContext` (React Context + provider) holds
`{ session: UserSessionDto | null, isLoading: boolean }` plus `login()`, `logout()`, and
`clearSession(reason?: 'expired')` functions. `useSession()` is a thin hook wrapping
`useContext(SessionContext)`. `authService.ts` only makes the three HTTP calls
(`login`/`logout`/`me`); it never touches React state — the context calls into the service and
updates its own state from the result, keeping the layering from Constitution Principle I intact.

**Rationale**: React's built-in Context API is the smallest option that satisfies "expose session
to the whole app" without adding a state-management library (Redux/Zustand/Jotai), which would be
an unjustified new dependency under Principle II. The app has exactly one piece of cross-cutting
shared state (the session) — Context is the standard, zero-dependency tool for exactly that case.

- **Alternatives considered**:
  - *A state-management library* — rejected: no other shared state exists in the app yet: one
    Context is proportionate; a library would be solving a problem this app doesn't have.
  - *Prop-drilling the session from `AppRouter`* — rejected: the session is needed in unrelated
    branches of the tree (Sidebar, HomePage, ShipmentList) — drilling it through every layout
    would be more code and more fragile than a Context.

## Decision 3 — Route protection mechanism

**Decision**: A `ProtectedRoute` component wraps the authenticated route subtree in
`AppRouter.tsx`. It reads `useSession()`; while `isLoading` (initial `GET /api/auth/me` check on
app boot) it renders a lightweight loading state; once resolved, it renders `<Outlet />` if a
session exists, or `<Navigate to="/login" replace state={{ reason: <optional> }} />` if not. The
`/login` route itself renders outside this wrapper (public). `AuthenticatedLayout` (Sidebar +
`<Outlet />`) renders inside the protected subtree, so every authenticated screen automatically
gets the sidebar without repeating layout code per page (satisfies spec FR-006).

**Rationale**: Matches the router already in the stack (React Router 7) with no new routing
dependency; keeps the "redirect to login" logic in exactly one place (satisfies FR-004/FR-012)
instead of duplicated per-page checks.

- **Alternatives considered**: Checking session state inside every individual page component —
  rejected, violates DRY and risks a page forgetting the check (exactly the kind of gap FR-004
  exists to close).

## Decision 4 — Session-expiry detection (spec FR-015)

**Decision**: On app boot, `SessionContext` calls `GET /api/auth/me` once to establish whether a
session cookie is currently valid (this also covers the "already logged in, refreshed the tab"
case). After that, any `services/*` call that receives an HTTP 401 from the backend calls
`clearSession('expired')` before rethrowing/surfacing its normal error — `ProtectedRoute` then
naturally redirects to `/login`, and the login screen reads the `expired` reason (via router state
or a query param) to show the brief message required by FR-015. This requires each service
function's existing `if (!response.ok)` error handling to special-case status `401` and call
`clearSession('expired')` — a small, consistent addition, not a new abstraction like a fetch
interceptor/wrapper library.

**Rationale**: Reuses the error-handling shape already present in every `services/*` function
(`getErrorMessage`, `ApiError`) instead of introducing an axios-style interceptor pipeline, which
would be a new pattern and likely a new dependency. `SessionContext` is the one place that already
owns "what happens when the session is no longer valid," so routing 401s there keeps that logic
centralized.

- **Alternatives considered**: A dedicated `fetch` wrapper/interceptor shared by all services —
  reasonable, but a larger refactor of the existing service layer than this feature needs; noted
  as a future improvement, not done here (Principle III: smallest change that satisfies the spec).

## Decision 5 — Role → sidebar module mapping (frontend-owned constant)

**Finding**: No backend endpoint returns "which modules can role X see" — this is purely a
frontend navigation concern layered on top of the `role` string already in `UserSessionDto`.

**Decision**: Encode the mapping confirmed in spec Assumptions/Clarifications as a static
TypeScript constant in `src/types/auth.ts` (e.g. `SIDEBAR_MODULES_BY_ROLE: Record<Role,
ModuleId[]>`), not fetched or configurable at runtime:

| Role | Sees |
|---|---|
| `SuperAdmin` | All 6 modules (Shipments functional; Branches/Customers/Employees/Orders/Vehicles as references) |
| `BranchManager` | Shipments only |
| `Operator` | Shipments only |
| `WarehouseStaff` | Shipments only |
| `Driver` | No functional modules (identity + logout only) |

**Rationale**: Matches the spec exactly (post-clarification); a static map is the simplest correct
implementation — no backend change or new endpoint required, and it's trivially revertible/editable
if the mapping changes later.

## Decision 6 — Role → shipment action mapping (from the real backend controller)

**Finding**: Re-confirmed against `ShipmentController.cs`:
- `GET /api/shipment` (list) and `GET /api/shipment/{trackingNumber}`: `BranchManager`,
  `Operator`, `WarehouseStaff`.
- `POST /api/shipment` (create) and `PATCH /api/shipment/{trackingNumber}/status` (edit status):
  `BranchManager` only.

**Decision**: `ShipmentList`'s "Nuevo envío" button and each row's "Editar" button are shown only
when `session.role === 'BranchManager'`. Any role that can reach the Shipments module at all
(`BranchManager`, `Operator`, `WarehouseStaff`, `SuperAdmin`) can still browse/filter/search per
spec FR-013 — those three actions don't call the gated endpoints. Encoded as a small
`canManageShipments(role)` helper next to the sidebar role map in `src/types/auth.ts`, not
duplicated ad hoc inside `ShipmentList.tsx`.

- **Alternatives considered**: Hiding the whole Shipments screen from `Operator`/`WarehouseStaff`
  — rejected, contradicts the backend's own read permissions and spec US5, which explicitly keeps
  browsing available to view-only roles.

## Decision 7 — shadcn/ui setup on this stack

**Finding**: This project has no `@/*` path alias configured yet (`tsconfig.app.json` has no
`paths`, `vite.config.ts` has no `resolve.alias`) — shadcn's CLI (`npx shadcn@latest init`)
expects one and will prompt to add it if missing, writing to `components.json`, `tsconfig.app.json`
(`paths: { "@/*": ["./src/*"] }`), and `vite.config.ts` (`resolve.alias`). Tailwind 4 is already
present via `@tailwindcss/vite`, which current shadcn CLI versions support (Tailwind v4 mode).

**Decision**: Run the CLI init as the first task in this feature (before any component-level
work), accept the generated `@/*` alias wiring, and add components one at a time via `npx shadcn
add <name>` only for what's actually used this feature (button, input, label, card, avatar,
separator, sheet, tooltip, skeleton, alert — final list confirmed against what `LoginForm`/
`Sidebar`/`HomePage`/`ShipmentList` actually render). No component is pre-installed speculatively.

- **Alternatives considered**: Manually vendoring only the Radix primitives needed without the
  shadcn CLI — rejected, defeats the purpose of the user's explicit request (shadcn's value is the
  CLI-generated, already-styled component code, not just the underlying Radix primitives).

## Decision 8 — Second cookie-attachment gap found live: `SameSite=Strict` + scheme mismatch — RESOLVED (backend, 2026-08-18)

**Symptom reported by the user**: after Decision 1's `.AllowCredentials()` fix and a backend
restart, login itself worked (the home screen showed the greeting), but navigating to
`/shipments` immediately kicked the user back to the login screen with the "session expired"
message — i.e. `SessionContext`'s `clearSession('expired')` was firing (see Decision 4), meaning
`getShipments()` was receiving an HTTP 401.

**Root cause**: `AllowCredentials()` only controls whether the *response* is readable by a
credentialed cross-origin request — it does not control whether the browser *attaches* the
session cookie to that request in the first place. That is governed by the cookie's own
`SameSite` attribute, still set in `Program.cs` (`ConfigureApplicationCookie`) to:

```csharp
options.Cookie.SameSite = SameSiteMode.Strict;
```

The frontend runs on `http://localhost:3000` (Vite dev server, no TLS) while the backend runs on
`https://localhost:7156` (per `launchSettings.json`, matching `VITE_API_BASE_URL`). Modern
browsers determine cookie "site" using **scheme + registrable domain**, not port — this is the
"schemeful same-site" enforcement (default in Chrome since v89, and in other current browsers).
Because the two origins differ in **scheme** (`http` vs `https`), the browser treats them as
**cross-site**, not same-site, despite both being `localhost`. `SameSite=Strict` cookies are never
sent on cross-site requests of any kind (not just top-level navigations) — so the browser silently
drops the cookie on every `fetch` from the frontend to the backend, regardless of
`credentials: 'include'` or the server's CORS policy. `Lax` would not fix this either — `Lax`
still withholds the cookie from cross-site `fetch`/XHR (it only relaxes top-level GET
navigations). Only `SameSite=None` (paired with `Secure`, which is already set via
`CookieSecurePolicy.Always`) permits a cookie to be sent on a cross-site `fetch`.

**Why login itself appeared to work despite this**: `SessionContext.login()` sets `session` state
directly from the `POST /api/auth/login` response **body** (`UserSessionDto`), not from a
follow-up cookie-authenticated request — so the home screen's greeting renders correctly from
in-memory state even if the `Set-Cookie` the browser received is later never sent back. The first
screen that depends on the cookie actually round-tripping is any subsequent authenticated call —
in this app, that's `ShipmentList`'s `getShipments()` call on `/shipments`, which is where the gap
became visible.

**Decision**: This is a backend cookie-configuration issue, not a frontend bug — no frontend code
changes were needed. Applied at the user's explicit confirmation (backend repo,
`ShipmentTracker.Web/Program.cs`):

```csharp
options.Cookie.SameSite = SameSiteMode.None;
```

`dotnet build` reported no `error CS` (code is valid); the only failures were file-copy lock
errors (`MSB3027`/`MSB3021`) because the backend process was running at the time — expected, and
resolved by restarting the backend, which is required anyway for a startup-config change to take
effect. This is a genuine, deliberate loosening of cross-site cookie protection, appropriate
*because* this is a legitimate split-origin SPA+API setup (and would remain necessary in any
deployment where the frontend and API are served from different origins).

- **Alternatives considered**:
  - *Serve the frontend over HTTPS in dev to match schemes* — would only address the scheme half
    of "site" if the domains also matched exactly; doesn't fully solve cross-origin cookie
    delivery on its own and adds local TLS setup complexity for no real benefit over fixing
    `SameSite` directly.
  - *Proxy the API through the Vite dev server* (same-origin from the browser's perspective) —
    would sidestep the cross-site cookie problem entirely, but changes `VITE_API_BASE_URL`
    semantics and how the app is deployed in production, which is a larger architectural change
    than this feature's scope; noted as a possible future alternative if `SameSite=None` proves
    undesirable long-term.
