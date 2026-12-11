# All-India Innovation Code Challenge — Frontend Platform

**30 Days. Real Problems. Meaningful Innovation.**

Official web platform for the **All-India Innovation Code Challenge**, organised by **PMRG Solutions**. Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **React Three Fiber / Three.js**, and **Framer Motion**.

> **Separated Repository Architecture:** This repository contains the **Frontend application, system documentation, and deployment configs**. The Go REST API backend lives in its dedicated repository: [**Coding_Challenge_Registration_Backend**](https://github.com/Sugaam-dev/Coding_Challenge_Registration_Backend).

---

## Core Capabilities

- **Public Challenge Showcase & Live 3D Experience**
  - Dynamic event config, pricing tiers with GST breakdown, challenge tracks, categories, FAQs, timeline, prizes, and interactive challenge demo scenarios sourced live from the backend API.
  - Custom Three.js 3D rotating India network visual ([IndiaGlobe.tsx](frontend/src/components/three/IndiaGlobe.tsx)) and 3D tilt cards.
- **8-Step Registration & Approval-Gate Wizard**
  - OTP + Password participant onboarding with mandatory mobile number validation and server-persisted draft recovery.
  - Dynamic Solo / Team of 2 / Team of 4 participant forms with strict mobile number, category, and URL validation.
  - Captures payment readiness (`SELF_OR_TEAM`, `REIMBURSEMENT`, `NEED_WAIVER`), solution approach notes, and GST-inclusive fee schedule acknowledgment before entering **Under Review** (or direct checkout if payment approval is disabled).
- **Participant Portal (`/dashboard`)**
  - Live 5-stage application lifecycle tracker (`Applied → Review → Seat Priority → Payment Unlocked → Confirmed & R1`).
  - Cohort Seat Priority confirmation (`Confirm Seat Priority` / `Skip This Batch`).
  - Live payment window countdown, in-dashboard checkout modal (with Cashfree SDK helper in `lib/cashfree.ts`), Round 1 & Round 2 submissions, Account & Security profile panel (`DashboardAccountSecurityPanel.tsx` with mandatory mobile number), and authenticated **Official GST Tax Invoice PDF** download.
- **Role-Based Admin Console (`/admin`)**
  - Live Overview metrics plus Pre-Activation Demand & Revenue Forecast KPIs (`Willing YES`, `Projected Unpaid Revenue`, `Under Review Queue`).
  - Registration filtering (`status`, `seat priority`, `intent score ↓`, challenge, tier), bulk batch actions (capped at 100 per batch), custom Payment Activation / Extension deadline modal, Payment Reconciliation, Challenges/Categories/Submissions management, Notification & Audit logs, and live **Pricing, Split-Fee & Automatic GST (%)** configuration.
  - **Super Admin Accounts Management (`AdminAccountsPanel.tsx`):** Manage participants and admins, create/update admin roles, preview affected records, and confirm user/admin deletions.
- **Resilient API Client & Error Boundaries**
  - 30s fetch timeouts, automatic CSRF/refresh retry, `413`/`429` rate-limit handling, authenticated blob downloads (`lib/api.ts`), and Next.js `error.tsx`, `global-error.tsx`, and `not-found.tsx` pages.

---

## Repository Structure

```text
.
├── frontend/                  # Next.js 15 App Router application
│   ├── public/                # Static assets & brand imagery
│   ├── src/
│   │   ├── app/               # Route pages (/, /register, /dashboard, /admin, /challenges, etc.)
│   │   ├── components/        # Layout, landing, 3D, dashboard, and admin UI panels
│   │   ├── features/          # Registration wizard, form validation, OTP auth components
│   │   ├── hooks/             # Session & auth hooks
│   │   ├── lib/               # API fetch client with auto-refresh & CSRF handling
│   │   ├── services/          # Event API client & GST calculation preview helpers
│   │   └── types/             # Shared TypeScript interfaces synced with Go models
│   ├── Dockerfile             # Standalone production Next.js container build
│   └── package.json
├── docs/                      # Architecture, OpenAPI spec, DB schema, Auth, Payments, Deployment
├── infrastructure/            # Dockerfiles, Nginx reverse proxy, Prometheus/Grafana monitoring
└── docker-compose.yml         # Full-stack local/staging reference compose
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** and **npm**
- Running instance of the Backend API ([Coding_Challenge_Registration_Backend](https://github.com/Sugaam-dev/Coding_Challenge_Registration_Backend)) on `http://localhost:8080` (with Docker Redis started via `docker compose up -d redis` and backend via `go run .`)

### 1. Configure Environment Variables
```powershell
cd frontend
Copy-Item .env.example .env.local
```
Edit `frontend/.env.local`:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_APP_ENV=development
NEXT_PUBLIC_SITE_NAME="All-India Innovation Code Challenge"
```

### 2. Install Dependencies & Start Dev Server
```powershell
npm install
npm run dev
```
Open `http://localhost:3000`.

### 3. Available Scripts
Run inside `frontend/`:

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server (`localhost:3000`) |
| `npx tsc --noEmit` | Run strict TypeScript typecheck |
| `npm test` | Run Vitest unit & component tests |
| `npm run build` | Build production standalone Next.js bundle |
| `npm run start` | Copy static/public assets and run standalone server |
| `npm run prod` | Build and start production server |

---

## Production Deployment (Vercel / Docker)

- **Vercel:** Connect this repository and set **Root Directory** to `frontend`. Set `NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com/api/v1` and `NEXT_PUBLIC_APP_ENV=production`.
- **Same Parent Domain for Cookies:** Because participant and admin sessions rely on `HttpOnly` JWT & CSRF cookies, deploy frontend on `challenge.yourdomain.com` and backend API on `api.yourdomain.com` (same parent domain, with `COOKIE_DOMAIN=.yourdomain.com` on backend).
- **Docker:** Build standalone directly from `frontend/` via `docker build -t pmrg-challenge-frontend ./frontend`.

---

## Documentation
- [Architecture](docs/architecture.md)
- [API Documentation](docs/api-documentation.md) & [OpenAPI Spec](docs/openapi.yaml)
- [Database Schema](docs/database-schema.md)
- [Authentication & Security](docs/authentication.md)
- [Payment Integration (Dummy & Cashfree)](docs/payment-integration.md)
- [Security Checklist](docs/security-checklist.md)
- [Deployment & Rollback Guide](docs/deployment-guide.md)
