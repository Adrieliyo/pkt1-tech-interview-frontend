# Quickstart: Validating the Authenticated App Shell

No automated test suite exists in this repository. This is the manual validation procedure to run
against the real ShipmentTracker backend before considering this feature done.

## Prerequisites

- The ShipmentTracker backend running locally and reachable at the URL in `.env`
  (`VITE_API_BASE_URL`).
- **CORS credentials** (research.md Decision 1): `.AllowCredentials()` was added to the
  `"AllowReactApp"` policy and confirmed via `dotnet build` — **resolved**. Confirm your local
  backend has actually been restarted since that change (a `Program.cs` edit needs a restart, not
  hot reload) before assuming this is in effect.
- **Cookie `SameSite` attribute** (research.md Decision 8): `ConfigureApplicationCookie` now sets
  `options.Cookie.SameSite = SameSiteMode.None` in `Program.cs` — **resolved**. (Background: the
  frontend, `http://localhost:3000`, and backend, `https://localhost:7156`, differ in scheme, so
  browsers treat them as cross-site — "schemeful same-site" — and `Strict`/`Lax` cookies are never
  sent on cross-site `fetch` requests regardless of CORS settings; only `SameSite=None` with
  `Secure`, already set, works here.) If you still see login appear to work while every other
  authenticated screen bounces back to login with a "session expired" message, confirm the backend
  was actually restarted after this change — that exact symptom is this issue recurring.
- Both backend fixes above require a full restart of the backend process (not hot reload) to take
  effect — confirm that's been done before running the scenarios below.
- At least one seeded Identity user per role you want to test: `BranchManager`, `Operator`,
  `WarehouseStaff`, `Driver`, `SuperAdmin` — with known email/password.
- At least one shipment in the backend (for Scenario 4).

## Setup

```bash
npm install
npm run dev
```

Open the app (default `http://localhost:3000`).

## Scenario 1 — Route protection (US1 / FR-004 / SC-002)

1. With no prior login (clear cookies or use a private window), navigate directly to the app's
   home URL and to the shipments URL.
2. Confirm both redirect to `/login` instead of rendering their content.

**Pass condition**: every direct attempt to reach a non-login screen without a session lands on
login (SC-002).

## Scenario 2 — Login success and failure (US1 / FR-001–FR-003)

1. Submit the login form with a valid email/password for any seeded user. Confirm you land past
   login (home screen).
2. Log out (see Scenario 5) or open a fresh session, then submit an intentionally wrong password.
   Confirm a single generic error message appears — not one that reveals whether the email or the
   password was wrong.
3. If you have a way to lock an account (repeated failed attempts, per backend lockout config),
   confirm the message clearly says the account is locked, distinct from the generic message in
   step 2.

## Scenario 3 — Personalized home screen (US2 / FR-005)

1. Log in as a user known to have `fullName` set (any `Employee`-linked role). Confirm the home
   screen greets them by that name.
2. Log in as `SuperAdmin` (no linked Employee, so `fullName` is `null` per `UserSessionDto`).
   Confirm the greeting falls back to the email address instead.

## Scenario 4 — Role-scoped sidebar (US3 / FR-006–FR-009 / SC-004)

Repeat for each role:

| Role | Expected sidebar |
|---|---|
| `SuperAdmin` | All 6 modules; Shipments is a working link, the other 5 are visibly present but non-functional |
| `BranchManager` / `Operator` / `WarehouseStaff` | Only Shipments, as a working link |
| `Driver` | No functional module links — only their own identity and the logout control |

For every role, also confirm the sidebar shows that user's own name (or email) and role.

**Pass condition**: matches the table above with zero mismatches (SC-004).

## Scenario 5 — Logout actually ends the session (US4 / FR-010–FR-012 / SC-003)

1. While logged in, click the logout control.
2. Confirm you land back on `/login`.
3. Try to navigate directly back to an authenticated URL (e.g. via browser back button or typing
   the URL). Confirm you're redirected to `/login` again — not shown stale content.

**Pass condition**: no post-logout attempt reaches an authenticated screen (SC-003).

## Scenario 6 — Shipment actions match role (US5 / FR-013 / SC-005)

1. Log in as `BranchManager`. Confirm "Nuevo envío" and each row's "Editar" are visible and work.
2. Log in as `Operator` or `WarehouseStaff`. Confirm those controls are **not** shown, while
   browsing, the status filter, and tracking-number search all still work normally.

## Scenario 7 — Session expiry mid-use (Edge Case / FR-015)

1. Log in successfully.
2. Force the session to become invalid without using the app's own logout (e.g., expire/delete
   the cookie via browser dev tools, or log out from another tab/window using the same account).
3. Trigger any action that calls the backend (e.g., change the status filter on the shipment
   list).
4. Confirm you're redirected to `/login` with a visible "your session expired" message — not a
   silent redirect or a broken screen.

## Final check

Before marking the feature done, also run the standard quality gates:

```bash
npx tsc -b
npx eslint src/
npx vite build
```

All three must complete without new errors (pre-existing, unrelated errors from prior features may
remain, per constitution Principle III).
