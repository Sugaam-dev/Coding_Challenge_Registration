# Authentication & Session Security

## Cookie-Based JWT Architecture
- Access Tokens: Short-lived HS256 JWT (`15m` default) stored strictly in `HttpOnly` cookies (`pmrg_access_token` for participants, `pmrg_admin_access_token` for admins). Never stored in `localStorage` or `sessionStorage`.
- Refresh Tokens: 32-byte cryptographically random opaque tokens stored in separate `HttpOnly` cookies scoped to `/api/v1` (`pmrg_refresh_token`, `pmrg_admin_refresh_token`), with only their SHA-256 hash stored in PostgreSQL (`user_sessions` / `admin_sessions`).

## Refresh Token Rotation & Reuse Detection
Every `POST /api/v1/auth/refresh` (and `/admin/auth/refresh`):
1. Acquires a `FOR UPDATE` row lock on the session record inside a PostgreSQL transaction.
2. Checks if `revoked_at IS NOT NULL`. If already revoked, **token reuse is detected**: the entire `session_family_id` is immediately revoked and logged to `audit_logs`.
3. Otherwise marks the old token rotated (`revoked_reason = 'rotated'`), issues a new session row in the same family, and sets fresh HttpOnly cookies.

## Frontend Single-Flight Refresh
`frontend/src/lib/api.ts` uses `credentials: "include"` and a shared `refreshPromise` lock so concurrent `401` responses trigger at most one refresh call without infinite loops.

## Participant vs Admin Isolation
- Participants authenticate passwordlessly using single-use, SHA-256 hashed 6-digit email OTPs with attempt limits and resend cooldowns.
- Administrators authenticate at `/admin/login` against `admin_users` using Argon2id password hashes and RBAC roles.
