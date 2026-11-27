# Payment Integration Architecture (Dummy Now, Cashfree-Ready)

## Provider Abstraction (`backend/internal/payments/provider.go`)
All registration & checkout flows depend strictly on the `payments.Provider` interface:
- `CreateOrder(ctx, OrderRequest)`
- `VerifyPayment(ctx, VerificationRequest)`
- `FetchOrderStatus(ctx, orderID)`
- `VerifyWebhookSignature(headers, rawBody)`

## Amount & Ownership Integrity
- Payable fees (`solo_fee_inr`, `team2_fee_inr`, `team4_fee_inr`) are read directly from PostgreSQL `events` on the backend. Frontend-submitted amounts are never accepted.
- Only the authenticated Team Leader can create or verify an order for their registration.

## Dummy Provider (Development & Staging)
- Simulates `SUCCESS`, `FAILED`, `CANCELLED`, and `PENDING` outcomes.
- Strictly blocked by both `config.Load()` and `DummyProvider.VerifyPayment()` when `APP_ENV=production` or `ENABLE_DUMMY_PAYMENT_SIMULATION=false`.

## Switching to Cashfree
1. Set `PAYMENT_PROVIDER=cashfree` and `ENABLE_DUMMY_PAYMENT_SIMULATION=false`.
2. Supply `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, `CASHFREE_WEBHOOK_SECRET`, and `CASHFREE_ENV`.
3. `CashfreeProvider.VerifyWebhookSignature` validates `x-webhook-timestamp` + raw body using Base64(HMAC-SHA256) and processes events idempotently via `applyPaymentStatusAtomic` with `SELECT ... FOR UPDATE` and unique `uq_successful_payment_per_registration` constraint.
