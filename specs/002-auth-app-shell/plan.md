# Implementation Plan: Authenticated App Shell

**Branch**: `002-auth-app-shell` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-auth-app-shell/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Add a cookie-session login gate in front of the existing `ShipmentList` screen: a login form,
an authenticated app shell (sidebar showing the current user's identity, role-scoped module
navigation, and a logout control), a personalized home screen, and route protection that redirects
unauthenticated visits to `/login`. Refactor `ShipmentList` so its create/edit controls are gated
by the logged-in user's actual role instead of always showing. Adopt shadcn/ui, explicitly
requested by the user, as the primitive component layer for all of the above instead of
hand-rolling accessible form/menu/dialog primitives. All backend facts below were re-verified
against the real backend repo (`C:\Users\Angel\Documents\ShipmentTracker`) at plan time, not
assumed.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2, targeting ES modules via Vite 8.1

**Primary Dependencies**: React 19, React Router 7 (now actually used for multi-route
navigation + route guarding), Tailwind CSS 4, native `fetch` — plus **shadcn/ui**, a new
dependency explicitly requested by the user (see Constitution Check for the Principle II
justification) and whatever it installs: `class-variance-authority`, `clsx`, `tailwind-merge`,
`lucide-react` (icons, needed for the logout icon button per spec FR-010), `tw-animate-css`,
`@fontsource-variable/geist`, and — confirmed once components were actually added at
implementation time — `@base-ui/react` (not `@radix-ui/*`; this project's shadcn CLI resolved to
the newer Base UI primitives under the `base-nova` style) as needed per component. The exact final
list is captured when each `npx shadcn add <component>` command runs in tasks.md — no dependency
is added outside what that CLI installs for the components actually used.

**Storage**: N/A — the browser holds no persistent auth state of its own; the ASP.NET Identity
session cookie (HttpOnly, set by the backend) is the only persistence mechanism, matching spec's
"no remember-me" assumption.

**Testing**: No automated test suite exists in this repository (unchanged from feature 001).
Verification is manual: `tsc -b`/`tsc --noEmit`, `eslint`, `vite build` as quality gates, plus the
scenarios in `quickstart.md` run against the real backend.

**Target Platform**: Modern desktop web browsers, served by Vite dev server / static build

**Project Type**: Single-page web application (frontend only), consuming the external
ShipmentTracker REST API

**Performance Goals**: Login → personalized home screen in a single page transition (SC-001); no
other formal latency target introduced

**Constraints**:
- Must not modify the backend. The CORS gap described below is a documented external blocker, not
  something this plan attempts to fix in the backend repo.
- No dependency beyond shadcn/ui and what its CLI installs (Constitution Principle II).
- Work must land as independently revertible slices matching the spec's user stories — login,
  shell/sidebar, logout, ShipmentList refactor — not one monolithic change (Constitution
  Principle III, and explicit user instruction).
- All backend calls, including the new auth ones, go through `services/` — no component may call
  `fetch` directly (Constitution Principle I, explicit user instruction).

**Scale/Scope**: 5 backend roles (`BranchManager`, `Operator`, `Driver`, `WarehouseStaff`,
`SuperAdmin`); sidebar lists 6 modules total (1 functional — Shipments — plus 5 shown only as
future references — Branches, Customers, Employees, Orders, Vehicles); single existing feature
screen (`ShipmentList`) refactored, no new business-data screens built.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | New auth calls live in `src/services/authService.ts` (only that layer calls `fetch`); session state exposed via a React Context + hook (`src/context/SessionContext.tsx`, `src/hooks/useSession.ts`), not ad hoc component state; shadcn primitives live under `src/components/ui/` as a primitives sub-layer, feature components (`Sidebar`, `LoginForm`, refactored `ShipmentList`) stay under `src/components/` as today | PASS |
| II. Minimal & Justified Dependencies | shadcn/ui is a **new** dependency — justified explicitly: the user requested it by name specifically to avoid hand-building accessible menu/dialog/form primitives from scratch; it does not duplicate anything already in the stack (Tailwind alone provides styling, not accessible component behavior). Called out here rather than added silently. No other new dependency introduced. | PASS (justified) |
| III. Small, Reversible Changes | Plan and tasks split the work into 4 independently revertible slices aligned to the spec's user stories (login, shell/sidebar+home, logout, ShipmentList role-gating) rather than one combined change | PASS |
| IV. Environment-Driven Configuration | No new env var needed — auth endpoints live under the same `VITE_API_BASE_URL` root already used by `shipmentService.ts`. `credentials: 'include'` is a per-request fetch option, not environment configuration, so it doesn't need an env var | PASS |
| V. Reusable, Type-Safe UI Components | shadcn components are generic, typed primitives reused across login form, sidebar, and shipment list; new `UserSessionDto`/`LoginDto` types added to `src/types/auth.ts` fully typed, no `any` | PASS |

No violations identified — Complexity Tracking is intentionally omitted, with one deliberate
architecture note: session state uses React's built-in Context API rather than an external state
library (Redux/Zustand/etc.), specifically to avoid a Principle II dependency question — this is a
design choice recorded here, not a violation needing justification.

**Post-Phase 1 re-check**: `data-model.md`, `contracts/`, and `quickstart.md` introduce no entity,
dependency, or configuration beyond what's listed above. Gate result unchanged: PASS on all five
principles.

## Project Structure

### Documentation (this feature)

```text
specs/002-auth-app-shell/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md         # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   ├── auth-endpoints.md
│   └── shipment-endpoint-roles.md
└── tasks.md              # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
components.json                      # NEW — shadcn/ui CLI config (aliases, style, theme)
tsconfig.app.json                    # MODIFIED — add `@/*` path alias for shadcn imports
vite.config.ts                       # MODIFIED — add resolve.alias for `@` -> `src`
src/
├── app/
│   ├── AppRouter.tsx                # MODIFIED — add /login route, protected route wrapper,
│   │                                 #   authenticated layout with Sidebar, Home route
│   ├── layouts/
│   │   ├── AppLayout.tsx            # UNCHANGED (kept as the bare outer shell if still needed)
│   │   └── AuthenticatedLayout.tsx  # NEW — renders Sidebar + Outlet, requires a session
│   └── routes/
│       ├── LoginPage.tsx            # NEW — hosts LoginForm
│       └── HomePage.tsx             # NEW — personalized greeting (spec US2)
├── components/
│   ├── ui/                          # NEW — shadcn-generated primitives (button, input, label,
│   │                                 #   card, avatar, separator, sheet, tooltip, skeleton, alert)
│   ├── auth/
│   │   └── LoginForm.tsx            # NEW
│   ├── layout/
│   │   ├── Sidebar.tsx              # NEW — module nav (role-scoped) + user identity + logout
│   │   └── ProtectedRoute.tsx       # NEW — redirects to /login when no session
│   ├── ShipmentList.tsx             # MODIFIED — role-gated create/edit controls
│   ├── ShipEditModal.tsx            # UNCHANGED
│   ├── ShipmentCreateModal.tsx      # UNCHANGED
│   └── Pagination.tsx               # UNCHANGED
├── context/
│   └── SessionContext.tsx           # NEW — holds current UserSessionDto | null, exposes
│                                     #   login/logout/refresh + a clearSession(reason) used on 401
├── hooks/
│   └── useSession.ts                # NEW — thin hook wrapping SessionContext
├── services/
│   ├── authService.ts               # NEW — login/logout/me calls only
│   └── shipmentService.ts           # MODIFIED — add `credentials: 'include'` to every fetch
├── lib/
│   └── utils.ts                     # NEW — shadcn's standard `cn()` class-merge helper
└── types/
    ├── auth.ts                      # NEW — UserSessionDto, LoginDto, sidebar module/role maps
    └── shipment.ts                  # UNCHANGED
```

**Structure Decision**: Stays a single-project frontend layout (no backend/frontend split needed
— this repo is frontend-only). New concerns get new sibling folders under `src/` that match the
existing layering: `context/`/`hooks/` for session state, `services/` for the new auth calls,
`components/ui/` for shadcn primitives, `components/layout/` and `components/auth/` for the new
feature components, `app/routes/` for the two new top-level screens. Nothing moves or is renamed
out of its current layer.

## Complexity Tracking

*No Constitution Check violations — table intentionally omitted.*
