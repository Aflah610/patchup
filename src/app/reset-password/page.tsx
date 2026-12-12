"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, inputCls } from "@/components/ui";
import { api } from "@/lib/client/actions";

export default function ResetPassword() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="relative z-10 mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center px-5">
      <h1 className="font-display text-[2.2rem]">Choose a new password</h1>
      <form className="mt-6 space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        try { await api("/api/auth", { body: { action: "update-password", password: pw } }); router.replace("/today"); }
        catch (e) { setErr(e instanceof Error ? e.message : "Couldn't update password."); }
      }}>
        <Field id="pw" label="New password" hint="At least 8 characters."><input id="pw" type="password" minLength={8} required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} /></Field>
        {err && <p role="alert" className="text-danger">{err}</p>}
        <Button type="submit" block>Save password</Button>
      </form>
    </div>
  );
}
