import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { authMode, env, isProduction } from "@/lib/env";
import { hmacHex, safeEqualHex, sessionSecret } from "./crypto";
import { repo } from "./repo";

export type SessionUser = {
  id: string;
  email: string | null;
  isAnonymous: boolean;
  role: "user" | "admin";
};

/* ------------------------------------------------------------------ */
/* Supabase                                                            */
/* ------------------------------------------------------------------ */

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are read-only there. Safe to ignore
          // because route handlers / proxy refresh sessions.
        }
      },
    },
  });
}

export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return createClient(env.supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/* ------------------------------------------------------------------ */
/* Development session (no Supabase configured). Never used in prod.   */
/* ------------------------------------------------------------------ */

const DEV_COOKIE = "pu_dev_session";

type DevPayload = { uid: string; email: string | null; iat: number };

function encodeDev(p: DevPayload) {
  const body = Buffer.from(JSON.stringify(p)).toString("base64url");
  return `${body}.${hmacHex(sessionSecret(), body)}`;
}

function decodeDev(token: string | undefined): DevPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqualHex(sig, hmacHex(sessionSecret(), body))) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as DevPayload;
  } catch {
    return null;
  }
}

async function setDevSession(p: DevPayload) {
  const store = await cookies();
  store.set(DEV_COOKIE, encodeDev(p), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
}

/* ------------------------------------------------------------------ */
/* Public API                                                           */
/* ------------------------------------------------------------------ */

export async function getSessionUser(): Promise<SessionUser | null> {
  if (authMode === "supabase") {
    const sb = await supabaseServer();
    const { data } = await sb.auth.getUser();
    const u = data.user;
    if (!u) return null;
    const profile = (await repo().getProfile(u.id)) ?? (await repo().upsertProfile({ id: u.id, email: u.email ?? null }));
    return { id: u.id, email: u.email ?? null, isAnonymous: !!u.is_anonymous, role: profile.role };
  }
  const store = await cookies();
  const dev = decodeDev(store.get(DEV_COOKIE)?.value);
  if (!dev) return null;
  const profile = (await repo().getProfile(dev.uid)) ?? (await repo().upsertProfile({ id: dev.uid, email: dev.email }));
  const role = profile.role === "admin" || (dev.email && env.devAdminEmails.includes(dev.email.toLowerCase())) ? "admin" : "user";
  return { id: dev.uid, email: profile.email, isAnonymous: !profile.email, role };
}

export type AuthResult = { ok: true; user?: SessionUser; message?: string } | { ok: false; error: string };

export async function startAnonymous(): Promise<AuthResult> {
  if (authMode === "supabase") {
    const sb = await supabaseServer();
    const { data, error } = await sb.auth.signInAnonymously();
    if (error || !data.user) return { ok: false, error: "Could not start a session. Please try again." };
    await repo().upsertProfile({ id: data.user.id, email: null });
    return { ok: true };
  }
  const uid = randomUUID();
  await repo().upsertProfile({ id: uid, email: null });
  await setDevSession({ uid, email: null, iat: Date.now() });
  return { ok: true };
}

/** Create an account, upgrading the current anonymous session if there is one (keeps progress). */
export async function signUp(email: string, password: string): Promise<AuthResult> {
  if (authMode === "supabase") {
    const sb = await supabaseServer();
    const emailRedirectTo = `${env.appUrl}/auth/callback`;
    let current = (await sb.auth.getUser()).data.user;
    // With "confirm email" on, a plain signUp returns no session until the link is clicked, so the
    // onboarding flow had nobody signed in and failed. Start a guest session first and attach the
    // email and password to it: the person is signed in right away, and the link confirms the email.
    if (!current) {
      const { data } = await sb.auth.signInAnonymously();
      if (data.user) {
        await repo().upsertProfile({ id: data.user.id, email: null });
        current = data.user;
      }
    }
    if (current?.is_anonymous) {
      const { error } = await sb.auth.updateUser({ email, password }, { emailRedirectTo });
      if (error) return { ok: false, error: friendlyAuthError(error.message) };
      return { ok: true, message: "Check your email to confirm your address. Your progress is kept." };
    }
    const { error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo } });
    if (error) return { ok: false, error: friendlyAuthError(error.message) };
    return { ok: true, message: "Check your email to confirm your account, then sign in." };
  }
  // Dev: attach the email to the current guest profile, or create one.
  const store = await cookies();
  const dev = decodeDev(store.get(DEV_COOKIE)?.value);
  const existing = await repo().findProfileByEmail(email);
  if (existing && existing.id !== dev?.uid) return { ok: false, error: "An account with that email already exists. Try signing in." };
  const uid = dev?.uid ?? randomUUID();
  await repo().upsertProfile({ id: uid, email: email.toLowerCase() });
  await setDevSession({ uid, email: email.toLowerCase(), iat: Date.now() });
  return { ok: true };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (authMode === "supabase") {
    const sb = await supabaseServer();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: "That email and password didn't match. You can reset your password below." };
    return { ok: true };
  }
  // Dev only: no password verification. Clearly labelled in the UI.
  const existing = await repo().findProfileByEmail(email);
  const uid = existing?.id ?? randomUUID();
  if (!existing) await repo().upsertProfile({ id: uid, email: email.toLowerCase() });
  await setDevSession({ uid, email: email.toLowerCase(), iat: Date.now() });
  return { ok: true };
}

export async function signOut() {
  if (authMode === "supabase") {
    const sb = await supabaseServer();
    await sb.auth.signOut();
  }
  (await cookies()).delete(DEV_COOKIE);
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  if (authMode === "supabase") {
    const sb = await supabaseServer();
    await sb.auth.resetPasswordForEmail(email, { redirectTo: `${env.appUrl}/auth/callback?next=/reset-password` });
  }
  // Same response whether or not the account exists (no account enumeration).
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

export async function updatePassword(password: string): Promise<AuthResult> {
  if (authMode !== "supabase") return { ok: false, error: "Password reset requires Supabase to be configured." };
  const sb = await supabaseServer();
  const { error } = await sb.auth.updateUser({ password });
  if (error) return { ok: false, error: "That reset link has expired. Please request a new one." };
  return { ok: true };
}

function friendlyAuthError(msg: string) {
  if (/already/i.test(msg)) return "An account with that email already exists. Try signing in.";
  if (/password/i.test(msg)) return "Please choose a stronger password (at least 8 characters).";
  return "Something went wrong creating your account. Please try again.";
}
