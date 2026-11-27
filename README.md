# PMRG Code for Society Challenge

**30 Days. Real Problems. Meaningful Innovation.**

Official event platform and registration management system for the **PMRG Code for Society Challenge**, organised by **PMRG Solutions** — an All-India Innovation & Coding Challenge.

## Monorepo Structure

```
.
├── frontend/          # Next.js (App Router), TypeScript, Tailwind CSS, Three.js/R3F, Framer Motion
├── backend/           # Go REST API (Chi), PostgreSQL, Redis, JWT HttpOnly Auth, Payment Engine
├── infrastructure/    # Dockerfiles, Nginx reverse proxy, Prometheus/Grafana monitoring
├── docs/              # Architecture, API (OpenAPI), DB schema, Auth, Payments, Security, Deployment
└── docker-compose.yml # Local & staging orchestration
```

## Quick Start (Development)

### Prerequisites
- Node.js 22+ & npm
- Go 1.24+
- PostgreSQL 16+ (or Docker Compose)
- Redis 7+ (optional in dev; falls back to in-memory store when `REDIS_URL` is unset in `development` mode)

### 1. Environment Variables
Copy `.env.example` files in `backend/` and `frontend/`:
- `backend/.env.example` -> `backend/.env`
- `frontend/.env.example` -> `frontend/.env.local`

### 2. Run Backend
```bash
cd backend
go mod tidy
go run ./cmd/server
```

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```

### 4. Docker Compose (Full Stack with Nginx Same-Origin Routing)
```bash
docker compose up --build
```

## Documentation
- [Architecture](docs/architecture.md)
- [API Documentation](docs/api-documentation.md) & [OpenAPI Spec](docs/openapi.yaml)
- [Database Schema](docs/database-schema.md)
- [Authentication & Security](docs/authentication.md)
- [Payment Integration (Dummy & Cashfree)](docs/payment-integration.md)
- [Security Checklist](docs/security-checklist.md)
- [Deployment & Rollback Guide](docs/deployment-guide.md)
