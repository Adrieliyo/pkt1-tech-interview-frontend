<!--
Sync Impact Report
- Version change: none (template, unratified) → 1.0.0
- Modified principles: n/a (initial ratification)
- Added sections:
  - Core Principles: I. Established Layered Architecture, II. Minimal & Justified
    Dependencies, III. Small, Reversible Changes, IV. Environment-Driven Configuration,
    V. Reusable, Type-Safe UI Components
  - Technology Stack Constraints
  - Development Workflow & Quality Gates
  - Governance
- Removed sections: none (placeholders replaced with concrete content)
- Deferred items: none
-->

# ShipmentTracker Frontend Constitution

## Core Principles

### I. Established Layered Architecture (NON-NEGOTIABLE)
The project MUST keep its existing layered structure: `app/` for routing and layout,
`components/` for presentational and feature UI, `services/` for API access, `types/` for
shared TypeScript contracts, and `hooks/` for reusable stateful logic. Components MUST NOT
call `fetch` directly or embed API URLs — all backend access goes through `services/`.
Business/formatting logic that is not purely presentational belongs in a hook or service, not
inline in JSX. Restructuring this layout (renaming top-level folders, merging layers, adopting
a different state-management paradigm) requires explicit justification recorded in the PR/commit
description; it MUST NOT happen as a side effect of an unrelated feature or bug fix.
**Rationale**: the codebase is intentionally simple and predictable ("Arquitectura sencilla
basada en rutas, layout, servicios y componentes" — README); consistent layering keeps a small
frontend easy to navigate and safe to hand off.

### II. Minimal & Justified Dependencies
Before adding any npm package, prefer the existing stack (React 19, Vite, TypeScript, Tailwind
CSS, React Router, native `fetch`) and browser/platform APIs. A new dependency MUST be justified
by a concrete need that cannot be reasonably met with current tools, and MUST be called out
explicitly to the user before being installed — never added silently as part of a larger change.
Dev-only tooling (linters, type defs) is held to a lower bar than runtime dependencies, but must
still avoid duplicating functionality already available in the stack.
**Rationale**: every added dependency increases bundle size, upgrade burden, and audit surface
for a project meant to stay lean and operable by a single frontend.

### III. Small, Reversible Changes
Changes MUST be scoped to what was requested and delivered as the smallest coherent diff that
satisfies it. Prefer several small, independently revertible edits over one large rewrite;
avoid speculative refactors, unrelated cleanups, or "while I'm here" changes bundled into the
same change set. Destructive or hard-to-reverse actions (deleting files, rewriting history,
broad renames) require explicit confirmation before being taken.
**Rationale**: small diffs are easy to review, easy to roll back, and reduce the chance that an
unrelated regression gets bundled with intended work — consistent with the project's technical
interview origins and ongoing incremental hardening (see "Carencias y oportunidades de mejora"
in the README).

### IV. Environment-Driven Configuration
Configuration that varies by environment — API base URLs, feature flags, external endpoints —
MUST be read from `import.meta.env` (Vite env vars), never hardcoded in source. Every required
variable MUST have a corresponding entry in `.env.example` with a safe placeholder value, and
`.env*` files (except `.env.example`) MUST stay out of version control. Code that depends on an
env var MUST fail fast with a clear error message if the variable is missing, rather than
falling back to a hidden default.
**Rationale**: the original hardcoded API URL was an explicit known gap; centralizing config
through env vars keeps the same source deployable against different backends without edits.

### V. Reusable, Type-Safe UI Components
Shared UI concerns (pagination, search inputs, modals, status badges, etc.) MUST be built as
standalone, generically-typed components or hooks under `components/`/`hooks/` rather than
duplicated inline inside feature components. All new code MUST be fully typed — no `any`, no
implicit untyped props — and MUST pass `tsc` and the project's `eslint` configuration without
introducing new errors. Presentational components (e.g. `Pagination`) MUST stay decoupled from
how their data is sourced (client-side array vs. server-paginated response) so they can be
reused across different data-fetching strategies.
**Rationale**: the app already relies on this pattern (`ShipEditModal`, `ShipmentCreateModal`,
`Pagination`); keeping it consistent avoids one-off, non-reusable UI logic accumulating over time.

## Technology Stack Constraints

The frontend is built on React 19, Vite, TypeScript, and Tailwind CSS, with React Router for
navigation and native `fetch` for API access — no additional HTTP client, state-management
library, or CSS framework is assumed. This is the baseline stack referenced by Principle II:
any deviation from it is a dependency decision and must clear that principle's bar. The app
consumes a single backend REST API (ShipmentTracker) whose base URL is supplied via
`VITE_API_BASE_URL`; assumptions about that API's shape (pagination via query params + response
headers, status codes, DTO field casing) MUST be verified against the actual backend contract
before being coded against, since the backend evolves independently of this repo.

## Development Workflow & Quality Gates

Before considering a change complete, run and confirm clean output from: `tsc -b` (or
`tsc --noEmit`), `eslint` on touched files, and `vite build`. Pre-existing lint/type errors
unrelated to the current change may be left as-is but MUST be called out rather than silently
ignored, and MUST NOT be fixed as an incidental part of an unrelated change (see Principle III).
UI changes MUST be sanity-checked against the actual rendered app (dev server) when feasible,
not assumed correct from type-checking alone. Any risky or destructive local operation (reverting
uncommitted work, force operations) requires checking `git status`/`git diff` first and confirming
with the user before proceeding.

## Governance

This constitution supersedes ad-hoc conventions for this repository. Any change to it (adding,
removing, or redefining a principle or section) is an amendment and MUST update the version
number, the Sync Impact Report at the top of this file, and the `Last Amended` date below.

**Versioning policy** (semantic):
- MAJOR: backward-incompatible removal or redefinition of a principle (e.g. dropping the
  layered-architecture requirement).
- MINOR: a new principle or materially expanded section is added.
- PATCH: wording clarifications, typo fixes, or non-semantic refinements.

**Compliance**: changes that conflict with a principle here must either be brought into
compliance or the constitution must be amended first with an explicit rationale — a principle
is not overridden silently by a single change. Feature planning and implementation commands in
this project read this document as the source of truth for architectural and workflow
constraints.

**Version**: 1.0.0 | **Ratified**: 2026-08-18 | **Last Amended**: 2026-08-18
