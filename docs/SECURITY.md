# Security and privacy design

## Authentication and authorization
- Supabase Auth: email and password with confirmation, password reset (`/auth/callback` → `/reset-password`), and anonymous sessions that can be upgraded to email later while keeping their data (`updateUser`).
- Every API route resolves the user **on the server** (`requireUser`/`requireAdmin`). User IDs are never taken from request bodies.
- Admins are identified by `profiles.role = 'admin'`. Clients cannot change roles: `profiles` has no update policy.
- `proxy.ts` only refreshes Supabase cookies. Authorization happens in the route handlers.

## Row Level Security (defence in depth)
The server connects with a privileged role and scopes every query by user. RLS is still enabled on **every** table, so the public anon key can never read other users' data:
- Personal tables: owner-only select, insert, update and delete.
- `entitlements` and `payment_orders`: owner read-only, so users can't self-grant access.
- `user_keys`, `payment_transactions`, `webhook_events`, `audit_events`, `journey_content`: **no client policies at all**.
- Verified by `tests/db/rls.test.ts`, run as the `authenticated` role against the real migration.

## Encryption of sensitive text
- Encrypted: journal entries, letters (recipient and body), day reflections, goals, boundary notes and intention, display name, and all mini-game states (which hold free text like star names).
- Scheme: a random 256-bit data key per user. Content is encrypted with AES-256-GCM, using associated data `userId:kind`, so rows can't be swapped between users or record types. The data key is wrapped by `JOURNAL_MASTER_KEY` (KEK) and stored in `user_keys`.
- **Not end-to-end.** The server decrypts so users can recover their account after losing a password. Don't market this as E2E.
- Deletion: removing `user_keys` crypto-shreds anything left in backups.
- Key management: keep the KEK in a secret manager, never in the database. Rotation (TODO): add `kek_version`, re-wrap data keys in a background job. Losing the KEK loses all journals, so back it up offline under two-person control.
- Not encrypted, by design: mood scores (1–5) and feeling tags, day progress, and boundary event types. These are needed for aggregate admin metrics and contain no free text. They are still owner-only under RLS.

## Payments
- Orders are created server-side at a fixed price (`brand.product`).
- Checkout verification: HMAC-SHA256 `order_id|payment_id` with the key secret, plus a server fetch of the payment to check order, amount, currency and status. Authorized payments are captured on the server.
- Webhooks: HMAC of the raw body with `RAZORPAY_WEBHOOK_SECRET`, compared in constant time. Deduplicated by `x-razorpay-event-id`. All state changes are idempotent (`unique(provider_payment_id, kind)`, grant/revoke are no-ops when repeated).
- A full refund or a chargeback revokes access, and a won dispute restores it. A partial refund keeps access (a business decision, so revisit it).
- Secrets come from environment variables only. Errors are logged as type and message, never request bodies.

## Other controls
- Zod validation on every input, with request size caps.
- In-memory rate limits on auth, sync, checkout, journal, letters, export and delete. **Replace with a shared store for multi-instance hosting.**
- Security headers: CSP (Razorpay origins only, no third-party analytics), HSTS, nosniff, frame-ancestors none, and a restrictive Permissions-Policy.
- The service worker never caches `/api/*` or `/admin`, never caches error responses, and caps its cache at 80 entries.
- Auth redirects (`/auth/callback?next=`) resolve the target and require the same origin, so `//host`, backslash and tab tricks can't send users off-site.
- Database TLS: set `DATABASE_CA_CERT` (Supabase's SSL certificate) so the server certificate is verified. Without it the connection is encrypted but not verified.
- Sandbox mode (`ALLOW_SANDBOX_IN_PRODUCTION=true`, used by the public preview) has no password checks and uses public dev secrets. Never set `DEV_ADMIN_EMAILS` there and never put real user data in it.
- No analytics SDKs anywhere. If marketing analytics are added, keep them on the marketing pages only, cookieless (e.g. Plausible), and never on `/support/journal`, `/support/letters` or the session routes.
- Data export (`/api/account/export`) returns decrypted JSON. Deletion removes the auth user, cascades all personal rows, and nulls `payment_orders.user_id` (accounting retention).

## OWASP checklist status
| Area | Status |
|---|---|
| A01 Broken access control | Server-side checks plus RLS, tested |
| A02 Crypto failures | AES-GCM, HMAC, constant-time compare, tested |
| A03 Injection | Parameterised SQL only; React escaping; no `dangerouslySetInnerHTML` with user data |
| A04 Insecure design | Entitlements only from verified payments |
| A05 Misconfiguration | Production refuses sandbox mode; headers set |
| A07 Auth failures | Supabase Auth; no account enumeration on reset. **Dev mode has no password check (dev only)** |
| A09 Logging | Audit log for payments, admin actions, export and deletion; no content in logs |
| Pending | External penetration test, dependency scanning in CI, CSP nonces (currently `unsafe-inline` scripts) |
