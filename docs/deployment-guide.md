# Deployment & Rollback Guide

## Production Topology
- Same-origin routing via Nginx (`infrastructure/nginx/nginx.conf`):
  - `event.pmrgsolutions.in/` -> Next.js (`frontend:3000`)
  - `event.pmrgsolutions.in/api/*` -> Go Backend (`backend:8080`)
- Terminate TLS (HTTPS) at your CDN/Load Balancer or Certbot-managed Nginx listener on `:443`, forwarding `X-Forwarded-Proto: https`.

## Production Environment Checklist
1. Set `APP_ENV=production`, `COOKIE_SECURE=true`, `ENABLE_DUMMY_PAYMENT_SIMULATION=false`.
2. Set strong 32+ byte random secrets for `JWT_ACCESS_SECRET` and `CSRF_SECRET`.
3. Configure managed PostgreSQL (`DATABASE_URL` with `sslmode=require`) and Redis (`REDIS_URL`).
4. Set `ALLOWED_ORIGINS=https://event.pmrgsolutions.in` and `FRONTEND_URL=https://event.pmrgsolutions.in`.
5. Configure SMTP credentials (`EMAIL_PROVIDER=smtp`) and Cashfree keys (`PAYMENT_PROVIDER=cashfree`).
6. Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` for initial Super Admin creation (remove after first boot).

## Deployment Steps
```bash
docker compose build
docker compose up -d postgres redis
docker compose up -d backend frontend nginx
```
Database migrations run automatically inside an advisory lock on backend startup (`schema_migrations`).

## Backups & Rollback
- **Database Backup**: Schedule `pg_dump -Fc` to encrypted object storage prior to every release.
- **Application Rollback**: Re-tag or deploy the previous container image digest (`docker compose up -d --no-deps backend frontend`) and restore DB snapshot if schema changes were applied.
- **Load Verification**: Run `k6 run backend/tests/load/k6_load_test.js` against staging to verify P95/P99 latency before promoting to production.
