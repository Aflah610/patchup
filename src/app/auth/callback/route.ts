import { NextResponse } from "next/server";
import { authMode } from "@/lib/env";
import { supabaseServer } from "@/lib/server/session";

// Handles Supabase email confirmation and password-recovery redirects.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/today";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/today";
  if (authMode === "supabase" && code) {
    const sb = await supabaseServer();
    await sb.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
