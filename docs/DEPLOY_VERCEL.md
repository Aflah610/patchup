# Deploy Patchup on Vercel

There are two stages. Stage A gives you a live link to look at today with no other accounts.
Stage B is the real launch setup. **Do not send real users to a Stage A deployment.**

## Stage A: preview link (about 5 minutes, no keys)

What you get: the full app on a `*.vercel.app` URL with **sandbox payments** (no real money) and **temporary storage**.
Accounts and progress are kept in `/tmp` on Vercel's servers, so they get wiped whenever Vercel restarts or scales the app.
This is for looking around and showing people, not for real users.

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import **Aflah610/patchup**. If it isn't listed, click "Adjust GitHub App Permissions" and give Vercel access to that repository.
3. Framework preset: **Next.js** (it's detected automatically). Leave the build settings at their defaults.
4. Open **Environment Variables** and add these:

   | Name | Value |
   |---|---|
   | `ALLOW_SANDBOX_IN_PRODUCTION` | `true` |
   | `PATCHUP_DEV_DB_FILE` | `/tmp/patchup-db.json` |
   | `SESSION_SECRET` | any long random string (run `openssl rand -base64 48`, or use a password generator) |
   | `JOURNAL_MASTER_KEY` | run `openssl rand -base64 32` |
   | `DEV_ADMIN_EMAILS` | your email, if you want to open `/admin` |
   | `NEXT_PUBLIC_APP_URL` | leave empty for now, and fill it in after the first deploy |

5. Click **Deploy**. When it finishes, copy the URL, set `NEXT_PUBLIC_APP_URL` to that URL, and redeploy (Deployments, then ⋯, then Redeploy).

Every push to `main` on GitHub now deploys automatically.

## Stage B: real launch

Do this only after the P0 items in [LAUNCH_BLOCKERS.md](LAUNCH_BLOCKERS.md) are handled (clinical and legal review, name check, Razorpay approval).

1. **Supabase**: create a project in a US region (for example East US) and follow "Production setup" in the README. Use the **pooler** connection string on port 6543 for `DATABASE_URL`, because Vercel runs many short-lived server instances.
2. **Razorpay**: enter the live keys and create the webhook pointing at `https://YOUR_DOMAIN/api/webhooks/razorpay`.
3. In Vercel, under Environment Variables (Production):
   - **remove** `ALLOW_SANDBOX_IN_PRODUCTION` and `PATCHUP_DEV_DB_FILE`
   - add every value from `.env.example`
   - generate a **new** `JOURNAL_MASTER_KEY` and keep a secure backup of it, because losing it makes every journal unreadable
4. Set the Vercel Function region to match Supabase (Project Settings, then Functions, then Region, for example `iad1` Washington DC).
5. Add your custom domain (Project Settings, then Domains), then update `NEXT_PUBLIC_APP_URL`, the Supabase Site URL and redirect URLs, and the Razorpay webhook URL to match.
6. Redeploy. If anything is missing, the app refuses to start and the Vercel logs say what (look for "Refusing to serve in production").

## Notes

- The free Hobby plan is meant for non-commercial use. Once you take payments, Vercel's terms require the Pro plan.
- The service worker never caches `/api` or `/admin`, so redeploys show up right away.
- The rate limiter is per instance on Vercel. A shared limiter is listed in LAUNCH_BLOCKERS (P1).
