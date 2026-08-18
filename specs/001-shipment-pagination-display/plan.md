# Implementation Plan: Shipment List Pagination Display

**Branch**: `001-shipment-pagination-display` | **Date**: 2026-08-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-shipment-pagination-display/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

`ShipmentList` already fetches shipments from a server-paginated backend endpoint and renders
the reusable `Pagination` component driven by real `page`/`totalPages` state (see
`src/components/ShipmentList.tsx`, `src/components/Pagination.tsx`,
`src/services/shipmentService.ts`). Auditing the current implementation against the spec's 9
functional requirements found it satisfies FR-001–FR-007 and FR-009, but has a real gap against
**FR-008**: nothing resets `page` to 1 when the currently viewed page becomes out of range for
reasons other than a filter/search change (e.g., the backend's total shrinks between loads). The
plan is a small, targeted fix to close that gap, plus an explicit decision on the currently-unused
`usePagination` hook, with no new dependencies and no backend changes.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2, targeting ES modules via Vite 8

**Primary Dependencies**: React 19, React Router 7 (unused by this feature), Tailwind CSS 4,
native `fetch` — no new dependency required (Principle II)

**Storage**: N/A — the frontend holds no persistent state; the backend ShipmentTracker API is the
system of record for shipments and pagination totals

**Testing**: No automated test suite exists in this repository. Verification for this feature is
manual: `tsc -b` / `tsc --noEmit`, `eslint` on touched files, `vite build` as required quality
gates (constitution "Development Workflow & Quality Gates"), plus the manual scenarios in
`quickstart.md` run against the real backend to validate each Success Criterion.

**Target Platform**: Modern desktop web browsers, served by Vite dev server / static build

**Project Type**: Single-page web application (frontend only), consuming an external REST API

**Performance Goals**: Page navigation must feel like a normal list refresh (SC-004) — no formal
p95 latency target is defined by the spec; none is introduced by this plan

**Constraints**: Must not modify the backend; must reuse the existing `Pagination` component
as-is; page size is fixed at 10 shipments per page (FR-009, already implemented)

**Scale/Scope**: Single existing route/component (`ShipmentList`); operator-facing internal tool;
data volume bounded by the backend's own page-size cap (observed max 50/page server-side)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Established Layered Architecture | Fix stays inside `components/` (`ShipmentList.tsx`); no new top-level folders, no component calling `fetch` directly | PASS |
| II. Minimal & Justified Dependencies | No new npm package introduced | PASS |
| III. Small, Reversible Changes | Single targeted effect/guard added to `ShipmentList.tsx`; no unrelated refactors bundled in | PASS |
| IV. Environment-Driven Configuration | No new configuration surface; existing `VITE_API_BASE_URL` usage untouched | PASS |
| V. Reusable, Type-Safe UI Components | `Pagination` stays decoupled from data source (no change needed to it); `usePagination` hook fate explicitly decided in research.md instead of left ambiguous | PASS |

No violations identified — the Complexity Tracking table is intentionally omitted.

**Post-Phase 1 re-check**: design artifacts (`data-model.md`, `contracts/shipments-endpoint.md`,
`quickstart.md`) introduce no new entities, no new dependencies, no new configuration, and no
new component/hook beyond the documented deletion of the unused `usePagination` hook. Gate
result unchanged: PASS on all five principles.

## Project Structure

### Documentation (this feature)

```text
specs/001-shipment-pagination-display/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md         # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── shipments-endpoint.md
└── tasks.md              # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── app/                        # routing/layout — untouched by this feature
├── components/
│   ├── ShipmentList.tsx        # MODIFIED: add out-of-range page recovery (FR-008)
│   ├── Pagination.tsx          # UNCHANGED: reusable presentational component
│   ├── ShipEditModal.tsx       # UNCHANGED
│   └── ShipmentCreateModal.tsx # UNCHANGED
├── services/
│   └── shipmentService.ts      # UNCHANGED (already reads X-Total-Count/X-Page/X-Page-Size)
├── hooks/
│   └── usePagination.ts        # DECISION NEEDED: remove (dead code) or keep as documented,
│                                # generically reusable client-side pagination utility
└── types/
    └── shipment.ts              # UNCHANGED (PagedResult<T> already defined)
```

**Structure Decision**: No new files or directories. All work stays within the existing
`components/` layer (`ShipmentList.tsx`), with a documentation-only decision recorded for
`hooks/usePagination.ts`. This matches the single-project frontend layout already in place —
no backend/frontend split needed since this repo is frontend-only and already has the layered
structure the constitution requires.

## Complexity Tracking

*No Constitution Check violations — table intentionally omitted.*
