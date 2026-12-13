import { NextResponse } from "next/server";
import { authMode } from "@/lib/env";
import { repo } from "@/lib/server/repo";
import { supabaseServer } from "@/lib/server/session";

// Handles Supabase email confirmation, password-recovery and Google sign-in redirects.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  // Resolve first, then require the same origin. This also rejects "//host", backslash and tab tricks.
  const target = new URL(url.searchParams.get("next") ?? "/today", url.origin);
  const safeNext = target.origin === url.origin ? target : new URL("/today", url.origin);

  const errorCode = url.searchParams.get("error_code") ?? url.searchParams.get("error");
  if (errorCode) {
    // A guest tried to link a Google account that already has its own Patchup account:
    // sign in to that account instead.
    if (/identity_already_exists|already/i.test(errorCode + (url.searchParams.get("error_description") ?? ""))) {
      const retry = new URL("/api/auth/google", url.origin);
      retry.searchParams.set("mode", "signin");
      retry.searchParams.set("next", safeNext.pathname + safeNext.search);
      return NextResponse.redirect(retry);
    }
    return NextResponse.redirect(new URL("/signin?error=google", url.origin));
  }

  if (authMode === "supabase" && code) {
    const sb = await supabaseServer();
    const { data } = await sb.auth.exchangeCodeForSession(code);
    // Keep the profile's email in step (e.g. a guest who just linked Google).
    if (data.user?.email) await repo().upsertProfile({ id: data.user.id, email: data.user.email });
  }
  return NextResponse.redirect(safeNext);
}
