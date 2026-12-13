"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { useSession } from "@/components/layout/Providers";
import { MoodFace } from "@/components/session/CheckIn";
import { ButtonLink, Chip, Eyebrow, Notice, Title, Toggle, inputCls } from "@/components/ui";
import { IconArrow } from "@/components/ui/icons";
import { api, setPrefs } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";
import { boundarySummary, completedDays, moodInsights } from "@/lib/journey";

const gameNames: Record<string, string> = {
  "ride-the-wave": "Ride the Wave", "fact-or-fear": "Fact or Fear?", "little-garden": "Little Garden", "what-can-i-control": "What Can I Control?",
  "rebuild-your-universe": "Rebuild Your Universe", "room-of-my-own": "A Room of My Own", "unsent-post-office": "Unsent Post Office",
  "thought-detective": "Thought Detective", "leaves-on-a-stream": "Leaves on a stream", "compassion-builder": "Kind message", "urge-map": "Urge map",
};

function Row({ href, title, detail }: { href: string; title: string; detail?: string }) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3 px-5 py-3 hover:bg-surface-2">
      <span className="flex-1"><span className="block text-[15px] font-semibold">{title}</span>{detail && <span className="block text-[13px] text-muted">{detail}</span>}</span>
      <IconArrow size={17} className="text-faint" />
    </Link>
  );
}

export default function MePage() {
  const { me } = useSession();
  const s = useAppState((x) => x);
  const ins = moodInsights(s.moods, s.sessions);
  const b = boundarySummary(s.boundary.startDate, s.boundary.events);
  const [notif, setNotif] = useState<{ enabled: boolean; reminderTime: string | null; quietHours: boolean } | null>(null);

  useEffect(() => {
    api<{ enabled: boolean; reminderTime: string | null; quietHours: boolean }>("/api/notifications").then(setNotif).catch(() => setNotif(null));
  }, []);
  function saveNotif(n: NonNullable<typeof notif>) {
    setNotif(n);
    setPrefs({ reminderTime: n.reminderTime });
    void api("/api/notifications", { body: { ...n, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } }).catch(() => {});
  }

  return (
    <div className="space-y-6 pt-8">
      <div>
        <Eyebrow>Me</Eyebrow>
        <Title className="mt-1">{s.prefs.name ? `${s.prefs.name}'s space` : "Your space"}</Title>
      </div>

      <section className="card p-5" aria-labelledby="ins-h">
        <h2 id="ins-h" className="font-display text-xl">What you&apos;ve explored</h2>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md bg-surface-2 p-3"><p className="font-display text-2xl">{completedDays(s.progress).length}</p><p className="text-[12px] text-muted">days</p></div>
          <div className="rounded-md bg-surface-2 p-3"><p className="font-display text-2xl">{ins.checkIns}</p><p className="text-[12px] text-muted">check-ins</p></div>
          <div className="rounded-md bg-surface-2 p-3"><p className="font-display text-2xl">{b.urgesManaged}</p><p className="text-[12px] text-muted">urges managed</p></div>
        </div>
        {ins.weekly.length > 0 && (
          <div className="mt-5">
            <p className="text-[13px] font-semibold text-muted">How you&apos;ve said you feel, week by week</p>
            <div className="mt-3 flex items-end gap-3 overflow-x-auto pb-1">
              {ins.weekly.slice(-8).map((w) => (
                <div key={w.week} className="flex flex-col items-center gap-1">
                  <MoodFace v={Math.round(w.average)} size={30} />
                  <span className="text-[11px] text-faint">{new Date(w.week + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {ins.commonFeelings.length > 0 && <p className="mt-4 text-[14px] text-muted">Words you&apos;ve used most: {ins.commonFeelings.map((f) => f.feeling.toLowerCase()).join(", ")}.</p>}
        {ins.favouriteTools.length > 0 && <p className="mt-1 text-[14px] text-muted">Tools you return to: {ins.favouriteTools.map((g) => gameNames[g.game] ?? g.game).join(", ")}.</p>}
        <p className="mt-4 text-[12.5px] text-faint">These are your own words and choices, not a diagnosis or a recovery score.</p>
      </section>

      <section className="card overflow-hidden p-0 divide-y divide-[var(--line)]">
        <Row href="/me/goals" title="Personal goals" detail={`${s.goals.filter((g) => g.status === "active").length} active`} />
        <Row href="/support/boundaries" title="Boundaries" detail={b.totalDays != null ? `${b.totalDays} days since you began` : "Set your boundary"} />
        <Row href="/journey" title="Progress and activities" />
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="pay-h">
        <h2 id="pay-h" className="font-display text-xl">{brand.product.name}</h2>
        {me?.premium ? (
          <Notice tone="safe">Unlocked. Thank you for supporting {brand.shortName}. It&apos;s a one-time purchase, so you&apos;ll never be charged again.</Notice>
        ) : (
          <>
            <p className="text-[14.5px] text-muted">Not unlocked yet. One payment opens all 30 days and every tool.</p>
            <ButtonLink href="/unlock" block>Unlock all 30 days · {me?.price?.label ?? brand.product.priceLabel}</ButtonLink>
          </>
        )}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="notif-h">
        <h2 id="notif-h" className="font-display text-xl">Reminders</h2>
        {notif ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="notif-on" className="text-[15px]">Gentle daily reminder</label>
              <Toggle id="notif-on" label="Gentle daily reminder" checked={notif.enabled} onChange={(v) => saveNotif({ ...notif, enabled: v })} />
            </div>
            {notif.enabled && (
              <input type="time" aria-label="Reminder time" value={notif.reminderTime ?? ""} onChange={(e) => saveNotif({ ...notif, reminderTime: e.target.value || null })} className={inputCls} />
            )}
            <Notice tone="warn">Your preference is saved, but reminder delivery (web push) isn&apos;t switched on in this version yet. We&apos;ll never send guilt-based or fear-based messages.</Notice>
          </>
        ) : <p className="text-[14px] text-muted">Sign in to manage reminders.</p>}
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="look-h">
        <h2 id="look-h" className="font-display text-xl">Appearance</h2>
        <div className="flex flex-wrap gap-2">
          {(["light", "dark", "system"] as const).map((t) => <Chip key={t} selected={(s.prefs.theme ?? "light") === t} onClick={() => setPrefs({ theme: t })}>{t === "system" ? "Match device" : t === "dark" ? "Forest" : "Paper"}</Chip>)}
        </div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="rm" className="text-[15px]">Reduce motion</label>
          <Toggle id="rm" label="Reduce motion" checked={s.prefs.reducedMotion === "on"} onChange={(v) => setPrefs({ reducedMotion: v ? "on" : "system" })} />
        </div>
      </section>

      <section className="card overflow-hidden p-0 divide-y divide-[var(--line)]">
        <Row href="/me/account" title="Account, privacy and data" detail={me?.user?.email ?? "Not signed in with email"} />
        <Row href="/privacy" title="Privacy notice" />
        <Row href="/safety" title="Crisis and safety resources" />
        {me?.user?.isAdmin && <Row href="/admin" title="Admin dashboard" />}
      </section>
    </div>
  );
}
