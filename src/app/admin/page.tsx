"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { outline } from "@/content/outline";
import { Logo } from "@/components/layout/Art";
import { useSession } from "@/components/layout/Providers";
import { Button, Chip, ErrorState, Notice, Spinner, inputCls } from "@/components/ui";
import { api } from "@/lib/client/actions";

type Metrics = {
  totalUsers: number; paidUsers: number; freeUsers: number; revenueCents: number; refundedCents: number; conversionRate: number;
  dayCompletions: Record<string, number>; usersReachedDay: Record<string, number>; gameSessions: Record<string, number>; openSupport: number;
};
type Tx = { id: string; orderId: string; providerPaymentId: string; kind: string; status: string; amountCents: number; createdAt: string; userId: string };
type Version = { id: string; version: string; status: string; notes: string; overrides: Record<string, unknown>; createdAt: string; publishedAt: string | null };
type SupportReq = { id: string; userId: string | null; kind: string; status: string; message: string; createdAt: string };
type Audit = { id: string; action: string; actorId: string | null; targetUserId: string | null; createdAt: string };

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const TABS = ["Overview", "Payments", "Customers", "Content", "Support", "Safety"] as const;

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="card p-5">
      <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-faint">{label}</p>
      <p className="mt-2 font-display text-3xl">{value}</p>
      {note && <p className="mt-1 text-[12.5px] text-muted">{note}</p>}
    </div>
  );
}

function Overview() {
  const [m, setM] = useState<Metrics | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<Metrics>("/api/admin/metrics").then(setM).catch((e) => setErr(e.message)); }, []);
  if (err) return <ErrorState message={err} />;
  if (!m) return <Spinner />;
  const max = Math.max(1, ...Object.values(m.dayCompletions));
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Registered users" value={m.totalUsers} />
        <Stat label="Paid / free" value={`${m.paidUsers} / ${m.freeUsers}`} />
        <Stat label="Net revenue" value={usd(m.revenueCents)} note={`Captured payments minus ${usd(m.refundedCents)} refunded`} />
        <Stat label="Conversion" value={`${(m.conversionRate * 100).toFixed(1)}%`} note="Active entitlements ÷ all users" />
      </div>
      <div className="card p-5">
        <p className="font-semibold">Aggregated retention (users who completed at least…)</p>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {Object.entries(m.usersReachedDay).map(([k, v]) => <div key={k} className="rounded-2xl bg-surface-2 p-3"><p className="font-display text-2xl">{v}</p><p className="text-[12px] text-muted">{k.replace("day", "Day ")}</p></div>)}
        </div>
      </div>
      <div className="card p-5">
        <p className="font-semibold">Completions by day</p>
        <div className="mt-4 flex h-32 items-end gap-1" role="img" aria-label="Completions per day bar chart">
          {outline.map((d) => {
            const v = m.dayCompletions[d.day] ?? 0;
            return <div key={d.day} title={`Day ${d.day}: ${v}`} className="flex-1 rounded-t bg-accent/70" style={{ height: `${(v / max) * 100}%`, minHeight: 2 }} />;
          })}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-faint"><span>Day 1</span><span>Day 30</span></div>
      </div>
      <div className="card p-5">
        <p className="font-semibold">Feature usage (completed activity sessions)</p>
        <ul className="mt-3 grid gap-1.5 text-[14px] sm:grid-cols-2">
          {Object.entries(m.gameSessions).sort((a, b) => b[1] - a[1]).map(([g, n]) => <li key={g} className="flex justify-between rounded-xl bg-surface-2 px-3 py-2"><span>{g}</span><span className="font-semibold">{n}</span></li>)}
        </ul>
      </div>
      <Notice>Metrics are aggregate counts only. Journal text, letters and reflections are encrypted and never appear in admin tools or analytics.</Notice>
    </div>
  );
}

function Payments() {
  const [tx, setTx] = useState<Tx[] | null>(null);
  const [filter, setFilter] = useState("all");
  useEffect(() => { api<{ transactions: Tx[] }>("/api/admin/payments").then((r) => setTx(r.transactions)).catch(() => setTx([])); }, []);
  if (!tx) return <Spinner />;
  const shown = tx.filter((t) => filter === "all" || (filter === "failed" ? t.status === "failed" : t.kind === filter));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{["all", "payment", "failed", "refund", "dispute"].map((f) => <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>{f}</Chip>)}</div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-[13.5px]">
          <thead className="text-[12px] uppercase tracking-wider text-faint"><tr>{["When", "Type", "Status", "Amount", "Provider ID", "User"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">No transactions yet.</td></tr>}
            {shown.map((t) => (
              <tr key={t.id} className="border-t border-line">
                <td className="px-4 py-3">{new Date(t.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3">{t.kind}</td>
                <td className={clsx("px-4 py-3", t.status === "failed" && "text-danger")}>{t.status}</td>
                <td className="px-4 py-3">{usd(t.amountCents)}</td>
                <td className="px-4 py-3 font-mono text-[12px]">{t.providerPaymentId}</td>
                <td className="px-4 py-3 font-mono text-[12px]">{t.userId.slice(0, 8)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Customers() {
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [res, setRes] = useState<{ user: { id: string; email: string; createdAt: string }; entitlement: { status: string; reason: string | null; grantedAt: string } | null } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function act(action: "lookup" | "grant" | "revoke") {
    setErr(null);
    try { setRes(await api("/api/admin/entitlements", { body: { email, action, reason: reason || undefined } })); }
    catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
  }
  return (
    <div className="max-w-xl space-y-4">
      <p className="text-[14px] text-muted">Look up a customer&apos;s access to fix payment or access problems. Every lookup and change is written to the audit log.</p>
      <div className="flex gap-2"><input aria-label="Customer email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="customer@email.com" className={inputCls} /><Button onClick={() => act("lookup")} disabled={!email}>Look up</Button></div>
      {err && <p role="alert" className="text-danger">{err}</p>}
      {res && (
        <div className="card space-y-3 p-5">
          <p className="font-semibold">{res.user.email}</p>
          <p className="text-[13px] text-muted">User {res.user.id} · joined {new Date(res.user.createdAt).toLocaleDateString()}</p>
          <p className="text-[14px]">Entitlement: <strong>{res.entitlement?.status ?? "none"}</strong> {res.entitlement?.reason && <span className="text-muted">({res.entitlement.reason})</span>}</p>
          <input aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required for changes)" className={inputCls} />
          <div className="flex gap-2"><Button variant="secondary" onClick={() => act("grant")}>Grant access</Button><Button variant="danger" onClick={() => act("revoke")}>Revoke access</Button></div>
        </div>
      )}
    </div>
  );
}

function Content() {
  const [data, setData] = useState<{ baseVersion: string; versions: Version[] } | null>(null);
  const [editing, setEditing] = useState<Version | null>(null);
  const [day, setDay] = useState(1);
  const [json, setJson] = useState("{}");
  const [err, setErr] = useState<string | null>(null);
  const [confirmPub, setConfirmPub] = useState(false);
  const load = useCallback(() => api<{ baseVersion: string; versions: Version[] }>("/api/admin/content").then(setData).catch((e) => setErr(e.message)), []);
  useEffect(() => { void load(); }, [load]);
  if (!data) return err ? <ErrorState message={err} /> : <Spinner />;

  function startNew() {
    setEditing({ id: "", version: `${data!.baseVersion}-r${data!.versions.length + 1}`, status: "draft", notes: "", overrides: {}, createdAt: "", publishedAt: null });
    setJson("{}");
  }
  async function saveDraft() {
    if (!editing) return;
    setErr(null);
    let ov: Record<string, unknown>;
    try { ov = { ...editing.overrides, [day]: JSON.parse(json) }; } catch { setErr("Day override must be valid JSON."); return; }
    if (Object.keys(ov[day] as object).length === 0) delete ov[day];
    try {
      const r = await api<{ id: string }>("/api/admin/content", { body: { action: "save", id: editing.id || undefined, version: editing.version, notes: editing.notes, overrides: ov } });
      setEditing({ ...editing, id: r.id, overrides: ov });
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Save failed"); }
  }
  async function publish(id: string) {
    try { await api("/api/admin/content", { body: { action: "publish", id, reviewerConfirmed: true } }); setConfirmPub(false); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Publish failed"); }
  }

  return (
    <div className="space-y-5">
      <Notice>The base journey ({data.baseVersion}) lives in version-controlled code. Here you can publish reviewed text changes (titles, explanations, prompts) as a new content version without a deploy. All therapeutic content must be approved by a qualified mental-health professional before publishing.</Notice>
      {!editing && <Button onClick={startNew}>New draft version</Button>}
      {editing && (
        <div className="card space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <input aria-label="Version" value={editing.version} onChange={(e) => setEditing({ ...editing, version: e.target.value })} className={inputCls} disabled={!!editing.id} />
            <input aria-label="Notes" value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} placeholder="Change notes / reviewer" className={inputCls} />
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="cday" className="text-[14px] font-semibold">Day</label>
            <select id="cday" value={day} onChange={(e) => { const d = Number(e.target.value); setDay(d); setJson(JSON.stringify(editing.overrides[d] ?? {}, null, 2)); }} className={inputCls + " max-w-[220px]"}>
              {outline.map((o) => <option key={o.day} value={o.day}>Day {o.day}: {o.title}</option>)}
            </select>
          </div>
          <label htmlFor="cjson" className="block text-[13px] text-muted">Overrides for this day (JSON). Allowed keys: title, checkInPrompt, completion, activityIntro, learn {"{heading, body[], basedOn}"}, realWorld {"{title, body}"}, reflection {"{prompts[]}"}.</label>
          <textarea id="cjson" rows={10} value={json} onChange={(e) => setJson(e.target.value)} className={inputCls + " font-mono text-[13px]"} />
          {err && <p role="alert" className="text-danger">{err}</p>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={saveDraft}>Save draft</Button>
            <Link href={`/journey/${day}`} target="_blank" className="inline-flex min-h-12 items-center rounded-full border border-line px-5 font-semibold">Preview live day</Link>
            <Button variant="ghost" onClick={() => setEditing(null)}>Close</Button>
          </div>
          <p className="text-[12.5px] text-faint">Edited days in this draft: {Object.keys(editing.overrides).join(", ") || "none"}</p>
        </div>
      )}
      <ul className="space-y-2">
        {data.versions.map((v) => (
          <li key={v.id} className="card flex flex-wrap items-center gap-3 p-4">
            <span className="flex-1"><span className="font-semibold">{v.version}</span> <span className={clsx("ml-2 rounded-full px-2 py-0.5 text-[12px]", v.status === "published" ? "bg-sage/20 text-sage" : "bg-surface-3 text-muted")}>{v.status}</span><span className="block text-[13px] text-muted">{v.notes} · days {Object.keys(v.overrides).join(", ") || "none"}</span></span>
            {v.status === "draft" && <Button size="sm" variant="secondary" onClick={() => { setEditing(v); setDay(1); setJson(JSON.stringify(v.overrides[1] ?? {}, null, 2)); }}>Edit</Button>}
            {v.status === "draft" && (confirmPub ? (
              <span className="flex items-center gap-2 text-[13px]"><span>Clinical reviewer approved?</span><Button size="sm" onClick={() => publish(v.id)}>Yes, publish</Button><Button size="sm" variant="ghost" onClick={() => setConfirmPub(false)}>Cancel</Button></span>
            ) : <Button size="sm" onClick={() => setConfirmPub(true)}>Publish</Button>)}
          </li>
        ))}
        {data.versions.length === 0 && <li className="text-[14px] text-muted">No content versions yet. Users see the base content.</li>}
      </ul>
      <Notice tone="warn">Audio upload isn&apos;t built yet. Night Comfort uses on-device generated tones and text guidance. See docs/LAUNCH_BLOCKERS.md.</Notice>
    </div>
  );
}

function Support({ safetyOnly }: { safetyOnly?: boolean }) {
  const [d, setD] = useState<{ requests: SupportReq[]; audit: Audit[] } | null>(null);
  const load = useCallback(() => api<{ requests: SupportReq[]; audit: Audit[] }>("/api/admin/support").then(setD).catch(() => setD({ requests: [], audit: [] })), []);
  useEffect(() => { void load(); }, [load]);
  if (!d) return <Spinner />;
  const reqs = d.requests.filter((r) => (safetyOnly ? r.kind === "safety" : r.kind !== "safety"));
  async function act(id: string, action: "resolve" | "process_deletion") {
    await api("/api/admin/support", { body: { id, action } });
    await load();
  }
  return (
    <div className="space-y-5">
      {safetyOnly && <Notice>Operational safety: reported problems with content or the app. Friendship moderation (Patchup Connect) is a Phase 2 feature and isn&apos;t enabled.</Notice>}
      <ul className="space-y-2">
        {reqs.length === 0 && <li className="text-muted">No requests.</li>}
        {reqs.map((r) => (
          <li key={r.id} className="card space-y-2 p-4">
            <p className="text-[12px] text-faint">{r.kind} · {r.status} · {new Date(r.createdAt).toLocaleString()} · user {r.userId?.slice(0, 8) ?? "anonymous"}</p>
            <p className="text-[14.5px]">{r.message}</p>
            {r.status === "open" && (
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => act(r.id, "resolve")}>Mark resolved</Button>
                {r.kind === "deletion" && r.userId && <Button size="sm" variant="danger" onClick={() => act(r.id, "process_deletion")}>Delete this account</Button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      {!safetyOnly && (
        <div className="card p-5">
          <p className="font-semibold">Audit log</p>
          <ul className="mt-3 space-y-1 font-mono text-[12px] text-muted">
            {d.audit.map((a) => <li key={a.id}>{new Date(a.createdAt).toISOString().slice(0, 19)} {a.action} actor={a.actorId?.slice(0, 8) ?? "system"} target={a.targetUserId?.slice(0, 8) ?? "-"}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const { me, loading } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  if (loading) return <Spinner />;
  if (!me?.user?.isAdmin) {
    return <div className="relative z-10 grid min-h-dvh place-items-center px-6 text-center"><div><p className="font-display text-2xl">Not available</p><Link href="/" className="mt-3 inline-block underline">Go home</Link></div></div>;
  }
  return (
    <div className="relative z-10 mx-auto max-w-6xl px-5 pb-16">
      <header className="flex min-h-16 items-center gap-3"><Logo className="size-8" /><p className="font-display text-xl">Stretford Labs · Admin</p></header>
      <nav className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-3">{TABS.map((t) => <Chip key={t} selected={tab === t} onClick={() => setTab(t)}>{t}</Chip>)}</nav>
      <div className="mt-4">
        {tab === "Overview" && <Overview />}
        {tab === "Payments" && <Payments />}
        {tab === "Customers" && <Customers />}
        {tab === "Content" && <Content />}
        {tab === "Support" && <Support />}
        {tab === "Safety" && <Support safetyOnly />}
      </div>
    </div>
  );
}
