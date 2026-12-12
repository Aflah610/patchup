# Testing

Results below were actually executed on 2026-12-11 in a Linux container. Nothing else is claimed.

| Suite | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | Clean |
| Production build | `npm run build` | Succeeds |
| Unit (content rules, journey logic, crypto, payments/webhooks, sync state) | `npm test` | **36 / 36 passed** |
| Database + RLS (Postgres 16 with a stub Supabase `auth` schema) | `TEST_DATABASE_URL=postgres://... npm run test:db` | **10 / 10 passed** |
| End-to-end (Playwright, Chrome, iPhone 13 and Pixel 7 viewports) | `npm run test:e2e` | **20 / 20 passed** |

## What the E2E suite covers
Onboarding, free days 1 to 3, server-side gate on day 4 (HTTP 402), progress sync across sign-out/sign-in,
sandbox purchase unlocking premium days and games, journal write/persist/export/delete,
cross-user and admin API isolation, admin dashboard showing no journal text, account deletion,
and no horizontal overflow on mobile widths.

## Not tested
- Real Safari / WebKit and real devices (only Chromium device emulation).
- Real Razorpay test or live keys (only the built-in sandbox provider, same HMAC scheme).
- Real Supabase Auth and hosted Postgres (only plain Postgres with an auth stub).
- Push notifications (not built), audio (not built), load testing, accessibility audit with a screen reader.

## Running the DB tests locally
Start Postgres 16, create an empty database, then:
`TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/patchup_test npm run test:db`
The suite loads `tests/db/supabase-stub.sql` and then the real migration.
