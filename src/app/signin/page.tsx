"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Pip } from "@/components/layout/Art";
import { useSession } from "@/components/layout/Providers";
import { Button, Field, Notice, inputCls } from "@/components/ui";
import { GoogleButton, OrDivider } from "@/components/ui/GoogleButton";
import { api, setPrefs } from "@/lib/client/actions";
import { flush } from "@/lib/client/store";

export default function SignIn() {
  const router = useRouter();
  const { refresh, me } = useSession();
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "google") setErr("Google sign-in didn't work. Please try again, or use your email.");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null); setMsg(null);
    try {
      if (mode === "reset") {
        const r = await api<{ message: string }>("/api/auth", { body: { action: "reset", email } });
        setMsg(r.message);
      } else {
        await api("/api/auth", { body: { action: "signin", email, password } });
        await refresh();
        setPrefs({ onboarded: true });
        router.replace("/today");
      }
    } catch (e) { setErr(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  }

  return (
    <div data-ground="sky" className="relative z-10 mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2"><Pip className="size-28" /></Link>
      <h1 className="font-display text-[2.9rem] leading-[0.95]">{mode === "signin" ? "Welcome back" : "Reset your password"}</h1>
      {mode === "signin" && me?.modes.auth === "supabase" && (
        <div className="mt-6 space-y-4">
          <GoogleButton next="/today" before={async () => { setPrefs({ onboarded: true }); await flush(); }} />
          <OrDivider />
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field id="email" label="Email"><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
        {mode === "signin" && <Field id="pw" label="Password"><input id="pw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Field>}
        {me?.modes.auth === "dev" && <Notice tone="warn">Development mode: passwords aren&apos;t checked.</Notice>}
        {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}
        {msg && <Notice tone="safe">{msg}</Notice>}
        <Button type="submit" size="lg" block disabled={busy}>{mode === "signin" ? "Sign in" : "Send reset link"}</Button>
      </form>
      <button onClick={() => { setMode(mode === "signin" ? "reset" : "signin"); setErr(null); setMsg(null); }} className="mt-4 text-[14px] font-semibold text-text underline underline-offset-4">
        {mode === "signin" ? "Forgot your password?" : "Back to sign in"}
      </button>
      <p className="mt-8 text-[14px] text-muted">New here? <Link href="/onboarding" className="font-semibold text-text underline underline-offset-4">Get started</Link></p>
    </div>
  );
}
