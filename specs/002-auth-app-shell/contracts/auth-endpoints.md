# Consumed Contract: `/api/auth/*` (backend, external)

Reflects `ShipmentTracker.Web/Controllers/AuthController.cs` as re-verified at plan time. This
project does not expose these endpoints — it only consumes them.

## `POST /api/auth/login` — public, no session required

**Request body** (`LoginDto`): `{ "email": string, "password": string }`

**Responses**:
| Status | Body | Meaning |
|---|---|---|
| 200 | `UserSessionDto` (see data-model.md) | Login succeeded; session cookie set via `Set-Cookie` |
| 400 | `{ errors: [{ property, message }] }` | Structural validation failure (e.g. empty email) |
| 401 | `{ message: "Invalid credentials." }` | Wrong email or password — generic, per backend's own FR-002-equivalent design |
| 423 | `{ message: "Account locked. Try again after {date}." }` | Account locked out |

**Frontend requirement**: the `fetch` call MUST use `credentials: 'include'` so the `Set-Cookie`
response is honored by the browser — see research.md Decision 1 for the known CORS caveat that
currently blocks this cross-origin.

## `POST /api/auth/logout` — requires session

No request body. Response: `204 No Content` on success. Backend also rotates the user's security
stamp server-side, so the previous cookie is invalid even if replayed — the frontend does not need
to do anything beyond clearing its own local session state and calling this endpoint.

## `GET /api/auth/me` — requires session

No request body. Responses:
| Status | Body | Meaning |
|---|---|---|
| 200 | `UserSessionDto` | Session still valid — used both on app boot and to refresh identity |
| 401 | (none) | Session missing/expired |

## Frontend responsibility if this contract changes

All three calls belong in `src/services/authService.ts` only — `SessionContext` calls into that
service, never `fetch` directly (Constitution Principle I). If the backend changes
`UserSessionDto`'s shape, only `src/types/auth.ts` and `authService.ts` need to change.
