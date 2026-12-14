import { NextResponse } from "next/server";
import { authMode, env } from "@/lib/env";
import { supabaseServer } from "@/lib/server/session";

/**
 * Starts "Continue with Google". A guest (anonymous) session is linked to the Google
 * account so their progress is kept; anyone else signs in normally. If linking isn't
 * possible (manual linking off, or that Google account already has a Patchup account),
 * it falls back to a normal Google sign-in.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const target = new URL(url.searchParams.get("next") ?? "/today", url.origin);
  const next = target.origin === url.origin ? target.pathname + target.search : "/today";
  if (authMode !== "supabase") return NextResponse.redirect(new URL("/signin?error=google", url.origin));

  const sb = await supabaseServer();
  const redirectTo = `${env.appUrl.replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent(next)}`;
  const current = (await sb.auth.getUser()).data.user;

  if (current?.is_anonymous && url.searchParams.get("mode") !== "signin") {
    const linked = await sb.auth.linkIdentity({ provider: "google", options: { redirectTo } });
    if (!linked.error && linked.data.url) return NextResponse.redirect(linked.data.url);
  }
  const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  if (error || !data.url) return NextResponse.redirect(new URL("/signin?error=google", url.origin));
  return NextResponse.redirect(data.url);
}
