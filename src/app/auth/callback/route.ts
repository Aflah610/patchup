import { NextResponse } from "next/server";
import { authMode } from "@/lib/env";
import { supabaseServer } from "@/lib/server/session";

// Handles Supabase email confirmation and password-recovery redirects.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  // Resolve first, then require the same origin. This also rejects "//host", backslash and tab tricks.
  const target = new URL(url.searchParams.get("next") ?? "/today", url.origin);
  const safeNext = target.origin === url.origin ? target : new URL("/today", url.origin);
  if (authMode === "supabase" && code) {
    const sb = await supabaseServer();
    await sb.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(safeNext);
}
