"use client";

import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { brand } from "@/config/brand";
import { outline, stages } from "@/content/outline";
import { useSession } from "@/components/layout/Providers";
import { CheckIn } from "@/components/session/CheckIn";
import { ButtonLink, Eyebrow, Notice } from "@/components/ui";
import { IconArrow, IconLock, IconMoon, IconPause, IconWave, IconSearch, IconPen } from "@/components/ui/icons";
import { addMood } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";
import { completedDays, currentDay, dayAccess, journeyComplete } from "@/lib/journey";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Hello, night owl";
}

const suggestions: Record<string, { href: string; title: string; body: string; Icon: typeof IconWave }> = {
  "Urges to text or check on them": { href: "/support/wave", title: "Ride the Wave", body: "For when the urge to reach out feels strong.", Icon: IconWave },
  "Overthinking, especially at night": { href: "/support/night", title: "Night Comfort", body: "A quiet, low-light space for difficult evenings.", Icon: IconMoon },
  "Feeling rejected or not enough": { href: "/support/detective", title: "Thought Detective", body: "Look at a painful thought with fresh eyes.", Icon: IconSearch },
  Loneliness: { href: "/support/journal", title: "Private journal", body: "Put what you're feeling into words.", Icon: IconPen },
};

function TodayInner() {
  const { me } = useSession();
  const params = useSearchParams();
  const s = useAppState((x) => x);
  const [checkedIn, setCheckedIn] = useState(false);
  const today = new Date().toDateString();
  const hasCheckedInToday = checkedIn || s.moods.some((m) => new Date(m.createdAt).toDateString() === today);
  const cur = currentDay(s.progress);
  const meta = outline.find((o) => o.day === cur)!;
  const access = dayAccess(cur, s.progress, !!me?.premium);
  const inProgress = s.progress[cur]?.status === "in_progress";
  const done = completedDays(s.progress).length;
  const finished = journeyComplete(s.progress);
  const justCompleted = params.get("completed");
  const goal = s.goals.find((g) => g.status === "active");
  const suggestion = (s.prefs.difficulties ?? []).map((d) => suggestions[d]).find(Boolean) ?? suggestions["Urges to text or check on them"];
  const completedToday = completedDays(s.progress).some((d) => s.progress[d].completedAt && new Date(s.progress[d].completedAt!).toDateString() === today);

  return (
    <div className="space-y-5 pt-8">
      <header>
        <p className="text-[14px] font-medium text-muted">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="mt-1 font-display text-[2.4rem] leading-[1.05]">
          {greeting()}{s.prefs.name ? `, ${s.prefs.name}` : ""}.
        </h1>
        <Link href="/guide" className="mt-3 inline-flex items-center gap-2 text-[14.5px] font-semibold text-moss underline decoration-1 underline-offset-[5px]">
          Talk it through with your guide <IconArrow size={15} />
        </Link>
      </header>

      <AnimatePresence>
        {justCompleted && (
          <m.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Notice tone="safe">Day {justCompleted} is done. Thank you for showing up for yourself.</Notice>
          </m.div>
        )}
      </AnimatePresence>

      {!hasCheckedInToday ? (
        <section className="card p-5" aria-label="Daily check-in">
          <CheckIn
            prompt="How are you, right now?"
            submitLabel="Save check-in"
            onSkip={() => setCheckedIn(true)}
            onSubmit={(m, f) => {
              addMood(m, f, "checkin");
              setCheckedIn(true);
            }}
          />
        </section>
      ) : null}

      {/* Today's session */}
      <section aria-label="Today's session">
        <Link href={access === "premium" ? "/unlock" : `/journey/${cur}`} className="card group relative block overflow-hidden p-6 transition-transform active:scale-[0.99]">
          <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full opacity-30 blur-2xl" style={{ background: `var(--${stages[meta.week - 1].tone})` }} />
          <Eyebrow>{finished ? "Journey complete" : `Day ${cur} of ${brand.totalDays} · ${stages[meta.week - 1].name}`}</Eyebrow>
          <h2 className="mt-2 font-display text-[1.9rem] leading-[1.1]">{finished ? "You've walked all 30 days" : meta.title}</h2>
          <p className="mt-2 text-[14.5px] text-muted">
            {finished ? "Revisit any day, or lean on your toolkit whenever you need it." : `${meta.activityLabel} · about ${meta.minutes} min`}
          </p>
          <div className="mt-5 flex items-center justify-between">
            <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink">
              {access === "premium" ? <><IconLock size={18} /> Unlock Day {cur}</> : finished ? "Open journey" : inProgress ? "Resume session" : completedToday ? "Continue when ready" : "Begin"}
              <IconArrow size={18} />
            </span>
            <span className="text-[13px] font-semibold text-faint">{done} of 30 explored</span>
          </div>
        </Link>
        {completedToday && !finished && access !== "premium" && (
          <p className="mt-2 px-2 text-[13px] text-faint">You&apos;ve already done a day today. It&apos;s fine to continue, or to rest and come back tomorrow.</p>
        )}
      </section>

      <Link href="/pause" className="card flex items-center gap-4 border-rose/30 p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-rose/15 text-rose"><IconPause /></span>
        <span className="flex-1">
          <span className="block text-[16px] font-semibold">Emergency Pause</span>
          <span className="block text-[13.5px] text-muted">Struggling right now? Take two minutes.</span>
        </span>
        <IconArrow size={18} className="text-faint" />
      </Link>

      {goal && (
        <section className="card p-5">
          <Eyebrow>Your goal</Eyebrow>
          <p className="mt-2 font-display text-xl">{goal.text}</p>
          <Link href="/me/goals" className="mt-2 inline-block text-[13.5px] font-semibold text-accent">See all goals</Link>
        </section>
      )}

      <Link href={suggestion.href} className="card flex items-center gap-4 p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lavender/15 text-lavender"><suggestion.Icon /></span>
        <span className="flex-1">
          <Eyebrow>Suggested for you</Eyebrow>
          <span className="mt-1 block text-[16px] font-semibold">{suggestion.title}</span>
          <span className="block text-[13.5px] text-muted">{suggestion.body}</span>
        </span>
      </Link>

      {me?.user?.isAnonymous && (
        <Notice tone="warn">
          Your progress is only on this device. <Link href="/me/account" className="font-semibold underline">Add an email</Link> to keep it safe.
        </Notice>
      )}
      {finished && <ButtonLink href="/journey" variant="secondary" block>See your 30 days</ButtonLink>}
    </div>
  );
}

export default function TodayPage() {
  return (
    <Suspense>
      <TodayInner />
    </Suspense>
  );
}
