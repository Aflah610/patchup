# Launch blockers and unfinished work

Prioritised. P0 must be done before any paying US user. P1 before public marketing. P2 soon after launch.
Nothing below is claimed as done. Status reflects what was actually built and tested on 2026-12-11.

## P0: must fix before taking money

| # | Item | Why | Status |
|---|------|-----|--------|
| 1 | **Clinical review of all 30 days, the 8 games and the Pause/Night content** | Content was written by an AI from a brief. It is marked DRAFT in `src/content/days.ts`. A licensed clinician (LCSW/LPC/psychologist) with breakup/grief experience must review wording, safety framing and escalation points. | Not started |
| 2 | **Legal review of Privacy Notice and Terms** | Pages at `/privacy` and `/terms` are placeholders written for structure, not legal text. Breakup/mood/journal data is "consumer health data" under Washington's My Health My Data Act and similar state laws (NV, CT). The seller is an India-based individual trading as Patchup, so the DPDP Act 2023 also applies. Needs a consumer-health privacy policy, consent flow review, and a refund policy. | Not started |
| 3 | **Name and trademark clearance** | "Patch Up Yourself" / "Patchup" availability was NOT checked (USPTO, app stores, domains, social handles). The brand lives in one file, `src/config/brand.ts`, so a rename is cheap. | Not verified |
| 4a | **Dodo Payments account (international cards)** | Razorpay account (registered as Taqwah Labs) shows "business type not supported for international card payments" (checked 2026-12-13). Dodo Payments was added as merchant of record for US cards: needs a verified Dodo account, a one-time product at $19.99 USD, live API key, webhook to `/api/webhooks/dodo`. Code tested only with a fake Dodo API. | Code ready, untested with Dodo |
| 4 | **Razorpay live account** | Razorpay must approve the business, enable International Cards, and allow USD settlement. The live flow (order, checkout, verify, webhook, refund, dispute) was only tested against the built-in **sandbox** provider, which uses the same HMAC scheme. It has never run against Razorpay test or live keys. | Code ready, untested with Razorpay |
| 5 | **Run against a real Supabase project** | Migrations and RLS were tested against plain Postgres 16 with a stub of Supabase's `auth` schema (10/10 pass). Real Supabase Auth (email confirm, password reset emails, anonymous sign-in upgrade) has not been run. | Untested on Supabase |
| 6 | **Age gate (18+)** | Onboarding states the app is for adults but does not verify age. At minimum add an explicit 18+ confirmation and record it. | Built 2026-12-13: required 18+ checkbox on onboarding, stored as `prefs.ageConfirmedAt`. Self-attested, not verified. |
| 7 | **Production keys and secrets** | `JOURNAL_MASTER_KEY`, `SESSION_SECRET`, Razorpay keys and webhook secret must be generated and stored in the host's secret manager. The app refuses to boot in production without them (`assertProductionSafe`). | Ops task |
| 7b | **Crisis resources removed from the UI (owner's decision, 2026-12-12)** | The 988/911 crisis card and links were removed from Pause, Support, Night Comfort, Safety and the home page. Only the Terms page mentions 988. Have the clinical and legal reviewers confirm this is acceptable for a US breakup-support product; the data is still in `src/content/support.ts` if it needs to come back. | Decision to review |
| 8 | **Remove `ALLOW_SANDBOX_IN_PRODUCTION`** from any production env | It exists only so E2E tests can run `next start`. | Ops task |

## P1: before public marketing

| # | Item | Notes |
|---|------|-------|
| 9 | **Real iPhone Safari and Android Chrome testing** | E2E ran in Chromium with iPhone and Pixel viewports only. WebKit was not tested. PWA install, safe areas, haptics, audio and service worker behaviour need real devices. |
| 10 | **Premium client-only tools are gated in the UI, not on the server** | Day content (days 4 to 30) and premium tool text are served only through entitlement-checked APIs. The game *code* for Garden, Room, Universe, Thought Detective and Night games ships in the JS bundle, so a determined person could run them. This is acceptable for a $19.99 self-help app, but be aware of it. |
| 11 | **Shared rate limiter** | Current limiter is in-memory per server instance. Use Upstash Redis or Supabase-backed limits when running more than one instance. |
| 12 | **Penetration test / security review** | OWASP checklist in `docs/SECURITY.md` is self-assessed. |
| 13 | **Apple Pay / Google Pay** | Not verified that Razorpay supports these for international USD cards on your account. Card checkout is the only path tested. |
| 14 | **Refund policy text and support inbox** | Refunds are processed in the Razorpay dashboard; the webhook revokes access. Draft policy live at `/refunds` (14-day full refund) and `/contact`; needs legal review and a monitored `NEXT_PUBLIC_SUPPORT_EMAIL`. |
| 15 | **Transactional email** | Supabase default emails must be replaced with branded SMTP (Resend/Postmark) and templates reviewed for privacy (no journal text, discreet subject lines). |
| 16 | **Validate with ~10 paying US users** | Before spending on ads, check completion of days 1 to 3 and conversion. |

## P2: soon after launch

| # | Item | Notes |
|---|------|-------|
| 17 | **Web push reminders** | Notification preferences are stored, but no push is sent. Needs VAPID keys, a push subscription table and a scheduled job. iOS needs the PWA installed to home screen. |
| 18 | **Audio** | Guided audio for Ride the Wave / Night Comfort is text and on-screen pacing only. Recording and hosting audio is not done. |
| 19 | **Master key rotation** | Per-user DEKs are wrapped by one `JOURNAL_MASTER_KEY`. A rotation script (unwrap with old, rewrap with new) is not written. Consider a cloud KMS. |
| 20 | **CSP nonces** | CSP currently allows `'unsafe-inline'` for scripts (needed for Next.js and the theme script). Move to nonce-based CSP. |
| 21 | **Admin content editor UI** | API supports publishing content overrides; the admin screen shows read-only metrics, payments, entitlements and support. |
| 22 | **Analytics provider** | Only first-party, content-free events are stored. No third-party analytics is wired; if added, keep it off `/support/journal`, `/support/letters` and reflections. |
| 23 | **Deployment** | Not deployed anywhere. See README "Deploy". |
