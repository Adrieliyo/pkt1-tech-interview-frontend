# Phase 0 Research: Shipment List Pagination Display

No external technology research was needed — the stack is fixed by the constitution
(Principle II) and no new dependency is being introduced. This phase instead audits the current
implementation against each functional requirement and resolves the two open decisions the user
flagged (out-of-range recovery mechanics, `usePagination` hook fate).

## Requirement-by-requirement audit

| Req | Current behavior (as of `src/components/ShipmentList.tsx`) | Status |
|---|---|---|
| FR-001 | `Pagination` renders whenever `totalPages > 1`, showing current page + total pages + next/prev | Met |
| FR-002 | `Pagination` returns `null` when `totalPages <= 1` (covers single-page and empty results, since `totalPages = Math.max(1, ceil(totalCount / PAGE_SIZE))`) | Met |
| FR-003 | `onPageChange={setPage}` wired to both buttons; changing `page` re-triggers the load effect | Met |
| FR-004 | "Anterior" `disabled={page <= 1}`, "Siguiente" `disabled={page >= totalPages}` | Met |
| FR-005 | `totalCount`/`totalPages` come from the backend's `X-Total-Count` header, not from `shipments.length` | Met |
| FR-006 | Status `<select>` `onChange` calls `setStatusFilter(...)` and `setPage(1)` together (batched) | Met |
| FR-007 | Debounced search effect calls `getShipmentByTrackingNumber` directly, independent of `statusFilter` — matches the clarified decision that search ignores the active filter | Met |
| FR-008 | `page` is reset to 1 from three explicit call sites (status filter change, search debounce, post-create), plus a fourth guard added in `loadShipments` itself: after a response, if the requested page exceeds the freshly computed total pages and isn't already 1, `page` resets to 1 (closes the general-case gap; see Decision below and tasks.md T004) | Met |
| FR-009 | `PAGE_SIZE` constant (imported as `DEFAULT_PAGE_SIZE` from `shipmentService.ts`, value `5`) passed to every `getShipments(status, page, PAGE_SIZE)` call | Met |

**Decision**: Close the FR-008 gap with a single, minimal guard rather than a new state-management
layer.

- **Approach**: After a successful `loadShipments` response, compare the requested `pageToLoad`
  against the freshly computed total pages (`Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE))`).
  If `pageToLoad` is out of range (greater than the new total pages) and isn't already `1`, reset
  `page` to `1`. Because `page` is a dependency of the existing load effect, this naturally
  triggers a single follow-up fetch of page 1 — no new effect, no new state variable.
- **Rationale**: Matches the clarified answer to "always reset to page 1" (spec Clarifications,
  2026-08-18) and reuses the existing effect/dependency wiring instead of introducing a second
  source of truth for "current valid page." Smallest possible diff (Principle III).
- **Alternatives considered**:
  - *Clamp to the last valid page instead of resetting to 1* — rejected; contradicts the
    clarified decision and adds branching logic for no added benefit here.
  - *Derive a `useEffect` that watches `[page, totalPages]` and corrects `page` before the fetch
    fires* — rejected as a second, redundant reactive path; doing the check inline right after
    the fetch response is simpler and avoids a double-render/double-fetch race.

## `usePagination` hook fate

**Decision**: Delete `src/hooks/usePagination.ts`.

- **Rationale**: It is dead code today — `ShipmentList` fully migrated to server-side pagination
  and no other component uses it. Constitution Principle III favors small, reversible diffs over
  speculative "might be useful later" code, and Principle V ties reusable components/hooks to
  actual reuse, not hypothetical reuse. Since it is tracked in git history, it is trivially
  recoverable (`git revert` / `git log -- src/hooks/usePagination.ts`) if a future feature needs
  purely client-side pagination over an already-fully-loaded array.
- **Alternatives considered**:
  - *Keep it, documented as a reusable utility for future listings* — rejected: no current
    consumer exists, and an untested, unused hook sitting in the tree is more likely to bit-rot
    or silently diverge from `Pagination`'s expectations than to be picked up correctly later.
    Re-adding it (or a corrected version) when a real second use case appears is cheap.

## Backend contract assumptions (carried into `contracts/shipments-endpoint.md`)

The `GET /api/shipment` endpoint returns the page's items as a plain JSON array in the body and
exposes pagination metadata via response headers (`X-Total-Count`, `X-Page`, `X-Page-Size`,
`X-Total-Pages`) rather than a wrapped JSON envelope — this was confirmed against the actual
backend controller signature in a prior session, after an earlier implementation incorrectly
assumed a `PagedResult` JSON body. `src/services/shipmentService.ts` already parses it correctly;
no change needed there. This is recorded as a contract reference so future changes don't
regress it.
