"use client";

import { useState } from "react";
import { useSession } from "@/components/layout/Providers";
import { Button, Field, Notice, Title, TopBar, inputCls } from "@/components/ui";
import { GoogleButton, OrDivider } from "@/components/ui/GoogleButton";
import { api } from "@/lib/client/actions";
import { flush, resetLocal } from "@/lib/client/store";

export default function AccountPage() {
  const { me, refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [support, setSupport] = useState("");

  async function upgrade(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const r = await api<{ message?: string }>("/api/auth", { body: { action: "signup", email, password } });
      setMsg(r.message ?? "Your account is saved. You can now sign in on other devices.");
      await refresh();
    } catch (e) { setErr(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  }

  async function signOut() {
    await flush();
    await api("/api/auth", { body: { action: "signout" } });
    resetLocal();
    window.location.assign("/");
  }

  async function del() {
    setBusy(true); setErr(null);
    try {
      await api("/api/account/delete", { body: { confirm: "DELETE" } });
      resetLocal();
      window.location.assign("/?deleted=1");
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't delete the account."); setBusy(false); }
  }

  async function sendSupport() {
    try { await api("/api/support", { body: { kind: "access", message: support } }); setSupport(""); setMsg("Thanks, we've received your message."); }
    catch (e) { setErr(e instanceof Error ? e.message : "Couldn't send."); }
  }

  return (
    <div className="space-y-6 pt-2">
      <TopBar back="/me" />
      <Title>Account, privacy and data</Title>
      {msg && <Notice tone="safe">{msg}</Notice>}
      {err && <p role="alert" className="text-[14px] text-danger">{err}</p>}

      {me?.user?.isAnonymous ? (
        <form onSubmit={upgrade} className="card space-y-4 p-5">
          <h2 className="font-display text-xl">Save your progress with an email</h2>
          <p className="text-[14px] text-muted">Right now, your journey is tied to this device. Adding an email lets you recover it and sign in elsewhere. Your progress is kept.</p>
          {me?.modes.auth === "supabase" && (
            <>
              <GoogleButton label="Save with Google" next="/me/account" before={() => flush()} disabled={busy} />
              <OrDivider />
            </>
          )}
          <Field id="em" label="Email"><input id="em" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></Field>
          <Field id="pw" label="Password" hint="At least 8 characters."><input id="pw" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} /></Field>
          <Button type="submit" block disabled={busy}>Save my account</Button>
        </form>
      ) : (
        <section className="card space-y-2 p-5">
          <h2 className="font-display text-xl">Signed in</h2>
          <p className="text-[15px] text-muted">{me?.user?.email}</p>
          {me?.modes.auth === "dev" && <Notice tone="warn">Development sign-in. Passwords aren&apos;t verified until Supabase is connected.</Notice>}
        </section>
      )}

      <section className="card space-y-3 p-5">
        <h2 className="font-display text-xl">Your data</h2>
        <p className="text-[14px] leading-relaxed text-muted">Journal entries, letters, reflections and personal notes are encrypted before storage. We don&apos;t sell data, and we don&apos;t run ad trackers.</p>
        <a href="/api/account/export" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line bg-surface-2 font-semibold">Download all my data (JSON)</a>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-display text-xl">Need help?</h2>
        <label htmlFor="sup" className="block text-[14px] text-muted">Trouble with access or a purchase? Please don&apos;t include personal or health details.</label>
        <textarea id="sup" rows={3} maxLength={2000} value={support} onChange={(e) => setSupport(e.target.value)} className={inputCls} />
        <Button variant="secondary" block disabled={!support.trim()} onClick={sendSupport}>Send to support</Button>
      </section>

      <Button variant="secondary" block onClick={signOut}>Sign out</Button>

      <section className="space-y-3 rounded-[var(--radius-card)] border border-danger/30 p-5">
        <h2 className="font-display text-xl text-danger">Delete account permanently</h2>
        <p className="text-[14px] leading-relaxed text-muted">This erases your journey, journal, letters and all personal data, and destroys the key that encrypted them. It can&apos;t be undone. A purchase record (amount and date, nothing personal) is kept for accounting. Your purchase can&apos;t be restored after deletion.</p>
        <label htmlFor="del" className="block text-[13px] font-semibold">Type DELETE to confirm</label>
        <input id="del" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} autoComplete="off" />
        <Button variant="danger" block disabled={confirm !== "DELETE" || busy} onClick={del}>Delete everything</Button>
      </section>
    </div>
  );
}
