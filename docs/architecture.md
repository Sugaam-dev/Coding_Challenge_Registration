# System Architecture — PMRG Code for Society Challenge

## Overview
The platform follows a modular monorepo architecture with strict separation between the public/dashboard frontend (`frontend/`) and the stateless REST API backend (`backend/`), fronted by a same-origin Nginx reverse proxy (`infrastructure/nginx/nginx.conf`).

```
Browser (event.pmrgsolutions.in)
    │
    ├── /          ──▶ Next.js 15 Frontend (SSR + Client SPA + 3D R3F Globe)
    └── /api/v1/*  ──▶ Go Chi Backend (Stateless REST API)
                         ├── PostgreSQL 16+ (ACID Transactions, Advisory Locks, Row Locking)
                         ├── Redis 7+ (Rate Limiting, OTP Cooldowns; MemoryStore fallback in dev)
                         ├── PaymentProvider Interface (DummyProvider | CashfreeProvider)
                         └── Notification Service (Console Dev Logger | SMTP)
```

## Backend Layering
`Handlers -> Services -> Repositories / PostgreSQL -> Models`
- **Handlers** (`backend/internal/handlers/`): Parse HTTP input, enforce request limits, bind cookies/headers, format consistent `APIResponse` JSON envelopes.
- **Services** (`backend/internal/services/`): Contain all business logic, validation, Argon2id hashing, OTP lifecycle, atomic registration & payment transactions, PDF generation, analytics aggregation, and audit logging.
- **Middleware** (`backend/internal/middleware/`): Security headers, body size caps, CORS allowlist, Origin/Referer + HMAC CSRF verification, Redis-backed rate limiting, HttpOnly JWT verification, and RBAC role enforcement.
