# Patch Up Yourself (Patchup)

*Not every patch-up needs two people.*

A mobile-first PWA from Stretford Labs: an interactive, psychology-informed 30-day self-help journey for adults (18+) after a breakup. Pricing is $19.99 one-time (₹499 in India). Nothing is free: Day 1, Emergency Pause and every tool need the payment.

> **Status: working beta, not launch-ready.** Read [`docs/LAUNCH_BLOCKERS.md`](docs/LAUNCH_BLOCKERS.md) before putting this in front of real users.

## Quick start (no accounts or keys needed)

```bash
npm install
npm run dev            # http://localhost:3000
```

With no environment variables set, the app runs in **device/sandbox mode**:
- Accounts are stored in `.data/dev-db.json`, and dev sign-in **does not check passwords**.
- Checkout uses a **sandbox** that still exercises the real server-side signature verification.
- To get admin, put `DEV_ADMIN_EMAILS=you@example.com` in `.env.local`, sign in with that email, then open `/admin`.

A production build refuses to start in this mode (see `src/lib/env.ts`).

## Production setup

1. **Supabase.** Create a project, then:
   - Auth: enable Email (with confirmations) and **Anonymous sign-ins**. Set the Site URL to your domain and add `https://YOUR_DOMAIN/auth/callback` to the redirect URLs.
   - Database: run the migration with `supabase db push`, or `DATABASE_URL=... npm run db:migrate`.
   - Admin: `update profiles set role='admin' where email='you@company.com';`
2. **Razorpay** (requires an approved account):
   - Activate International Payments (cards), and request Apple Pay and Google Pay if eligible. *None of these are verified for this account yet.*
   - Create a webhook to `https://YOUR_DOMAIN/api/webhooks/razorpay` with these events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`, `payment.dispute.created`, `payment.dispute.won`.
3. **Dodo Payments** (merchant of record for buyers outside India; India pays Razorpay in INR, detected from Vercel's `x-vercel-ip-country`):
   - Create a one-time product "Patchup Complete" at $19.99 USD and copy its `pdt_...` id to `DODO_PRODUCT_ID`.
   - Create an API key (`DODO_PAYMENTS_API_KEY`) and a webhook to `https://YOUR_DOMAIN/api/webhooks/dodo` with events `payment.succeeded`, `payment.failed`, `payment.cancelled`, `refund.succeeded`, `dispute.opened`, `dispute.won`, `dispute.cancelled`; copy its signing secret to `DODO_PAYMENTS_WEBHOOK_KEY`.
   - Set `DODO_ENVIRONMENT=test_mode` with test keys first, then `live_mode`. `PAYMENTS_PROVIDER=razorpay|dodo` forces one provider for every country; both webhooks stay active.
4. Copy `.env.example`, fill in every value, and store them in your host's secret manager.
5. Deploy. Step-by-step Vercel guide: [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md). Any Node 22 host also works: `npm run build && npm start`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest unit tests (content, journey logic, encryption, payments, webhooks, sync) |
| `TEST_DATABASE_URL=postgres://… npm run test:db` | Applies the migration to a **disposable** Postgres and tests RLS isolation, key protection, cascade deletion and payment idempotency |
| `npm run build && npm run test:e2e` | Playwright on iPhone and Pixel viewports (Chrome) |
| `npm run db:migrate` | Applies `supabase/migrations/*.sql` to `DATABASE_URL` |

## Architecture (modular monolith)

```
src/
  config/brand.ts          working brand (rename here)
  content/                 30-day journey (server-only), game decks, scenarios, Emergency Pause, crisis resources (not shown in the UI)
  lib/journey.ts           pure progress/boundary/insight logic (tested)
  lib/client/              local-first store + sync queue
  lib/server/              session/auth, envelope encryption, repo (memory | Postgres), payments, API helpers
  components/games/        8 mini-game systems + day activities
  components/support/      journal, letters, Night Comfort, boundaries, setbacks
  app/                     routes: marketing, onboarding, (app) Today/Journey/Support/Me, pause, admin, api
supabase/migrations/       schema + RLS
supabase/phase2-connect/   Patchup Connect draft schema (NOT applied)
tests/                     unit, db, e2e
docs/                      security, launch blockers, Connect architecture, testing
```

Key decisions:
- **Local-first progress.** Every change is applied on the device first, then queued as a typed op to `/api/sync`, which validates, encrypts and stores it. Missed days never reset anything.
- **Server-controlled access.** Session content for days 4–30 is served only from `/api/journey/[day]` after an entitlement check. Paid status changes only after server-verified payment or a signed webhook.
- **Privacy.** Free text is encrypted with per-user keys (AES-256-GCM, envelope encryption). This is **not** end-to-end encryption. See `docs/SECURITY.md`.
- **No AI inference.** Running costs are limited to hosting, the database and payment fees.
