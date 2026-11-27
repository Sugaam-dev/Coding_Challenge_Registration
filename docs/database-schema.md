# Database Schema — PostgreSQL

All tables are created via embedded, advisory-locked migrations in `backend/migrations/001_initial_schema.up.sql` and seeded via `002_seed_event_data.up.sql`.

## Tables
1. `users` — Participant accounts (passwordless verified email).
2. `user_sessions` — Hashed refresh tokens, `session_family_id` for token reuse detection, IP/UA metadata, revocation timestamp.
3. `otp_verifications` — Single-use SHA-256 hashed OTPs with attempt counters and expiry.
4. `admin_users` & `admin_sessions` — Separate administrator accounts with Argon2id hashes and RBAC roles (`super_admin`, `event_manager`, `finance_manager`, `read_only_analyst`).
5. `events` & `event_settings` — Configurable event fees, dates, venue, contact details, FAQs, proposed prizes, and policies.
6. `challenges` — The 4 societal challenge tracks (`medicine`, `water`, `reading`, `fraud`).
7. `teams` — Team technical profile (languages, skills, stack, links).
8. `registrations` — Authoritative registration state (`DRAFT`, `PENDING_PAYMENT`, `PAYMENT_PROCESSING`, `CONFIRMED`, `CANCELLED`, `EXPIRED`), backend-calculated `total_amount`, consent version & timestamp, and unique active-registration index per leader/event.
9. `participants` — Individual participant records supporting mixed student/graduate/professional/freelancer/other teams with unique email constraint per registration.
10. `registration_drafts` — Authenticated abandoned registration recovery drafts with configurable expiry (`DRAFT_EXPIRY_HOURS`).
11. `payments` & `payment_attempts` — Provider-independent payment orders with unique `uq_successful_payment_per_registration` constraint preventing double confirmation.
12. `registration_status_history` — Audit trail of every registration status transition.
13. `notifications` — Logged outbound email notifications (`SENT`, `LOGGED_DEV`, `FAILED`).
14. `audit_logs` — Security and admin audit records.
15. `idempotency_records` — 24-hour idempotency keys for order creation and payment verification.
16. `analytics_events` — Privacy-preserving funnel telemetry.
17. `contact_inquiries` — Contact form submissions.
