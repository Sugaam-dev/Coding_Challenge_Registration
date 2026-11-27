# Security Checklist

- [x] Access & Refresh tokens stored exclusively in `HttpOnly` cookies (zero `localStorage` / `sessionStorage` usage).
- [x] Short-lived JWT access tokens (15 minutes) + 7-day rotating refresh tokens hashed with SHA-256 in PostgreSQL.
- [x] Refresh token reuse detection revokes the entire `session_family_id` on replay.
- [x] CSRF double-submit HMAC verification (`X-CSRF-Token` + `pmrg_csrf_token`) + `Origin` / `Referer` validation on mutating routes.
- [x] Strict CORS allowlist with `AllowCredentials: true`.
- [x] Argon2id password hashing for admin accounts (`64 MiB`, `3` iterations, `2` parallelism).
- [x] Separate admin authentication & backend RBAC (`super_admin`, `event_manager`, `finance_manager`, `read_only_analyst`).
- [x] Financial endpoints & audit-logged manual reconciliation restricted to `super_admin` and `finance_manager`.
- [x] Dummy payment simulation strictly disabled in `production`.
- [x] Parameterized PostgreSQL queries (`pgx/v5`) preventing SQL injection.
- [x] `MaxBytesReader` (1 MiB), rate limiting (`Redis` / `MemoryStore`), and security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, CSP).
- [x] Idempotency keys and database row locking (`FOR UPDATE`) preventing concurrent double registration or double payment confirmation.
