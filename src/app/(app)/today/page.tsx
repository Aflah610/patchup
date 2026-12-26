"use client";

import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { brand } from "@/config/brand";
import { outline, stages } from "@/content/outline";
import { Pip } from "@/components/layout/Art";
import { Patch, patchCloth, Quilt } from "@/components/layout/Quilt";
import { useSession } from "@/components/layout/Providers";
import { CheckIn } from "@/components/session/CheckIn";
import { ButtonLink, Eyebrow, Notice } from "@/components/ui";
import { IconArrow, IconLock, IconMoon, IconWave, IconSearch, IconPen } from "@/components/ui/icons";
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
  const doneDays = completedDays(s.progress);
  const done = doneDays.length;
  const finished = journeyComplete(s.progress);
  const justCompleted = params.get("completed");
  const goal = s.goals.find((g) => g.status === "active");
  const suggestion = (s.prefs.difficulties ?? []).map((d) => suggestions[d]).find(Boolean) ?? suggestions["Urges to text or check on them"];
  const completedToday = completedDays(s.progress).some((d) => s.progress[d].completedAt && new Date(s.progress[d].completedAt!).toDateString() === today);

  return (
    <div className="space-y-4 pt-9">
      <header className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[15px] font-semibold text-muted">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="mt-1.5 font-display text-[2.9rem] leading-[0.94]">
            {greeting()}{s.prefs.name ? `, ${s.prefs.name}` : ""}.
          </h1>
        </div>
        <Pip mood={new Date().getHours() < 5 || new Date().getHours() >= 21 ? "asleep" : "smile"} className="-mb-1 size-[5.5rem] shrink-0" />
      </header>

      <AnimatePresence>
        {justCompleted && (
          <m.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Notice tone="safe">Day {justCompleted} is done. Thank you for showing up for yourself.</Notice>
          </m.div>
        )}
      </AnimatePresence>

      {/* Today's session: the patch being sewn today, as large as the screen allows. */}
      <section aria-label="Today's session">
        <Link href={access === "premium" ? "/unlock" : `/journey/${cur}`} className="card relative block overflow-hidden transition-transform active:scale-[0.985]">
          <div className="p-2.5 pb-0">
            <div className="grid place-items-center overflow-hidden rounded-[1.1rem]" style={{ background: patchCloth(cur) }}>
              <Patch day={cur} stitched={false} className="size-48" />
            </div>
          </div>
          <div className="p-5 pt-4">
            <p className="text-[14.5px] font-semibold text-muted">{finished ? "Journey complete" : `Day ${cur} of ${brand.totalDays}. ${stages[meta.week - 1].name}`}</p>
            <h2 className="mt-1 font-display text-[2.1rem] leading-[1]">{finished ? "You've walked all 30 days" : meta.title}</h2>
            <p className="mt-2 text-[15px] text-muted">
              {finished ? "Revisit any day, or lean on your toolkit whenever you need it." : `${meta.activityLabel}, about ${meta.minutes} minutes`}
            </p>
            <span className="mt-5 flex min-h-14 items-center justify-between rounded-md bg-button px-5 text-[16.5px] font-bold text-button-ink">
              <span className="inline-flex items-center gap-2">{access === "premium" ? <><IconLock size={18} /> Unlock Day {cur}</> : finished ? "Open journey" : inProgress ? "Resume session" : completedToday ? "Continue when ready" : `Begin Day ${cur}`}</span>
              <IconArrow size={20} />
            </span>
          </div>
        </Link>
        {completedToday && !finished && access !== "premium" && (
          <p className="mt-2 px-2 text-[13px] text-muted">You&apos;ve already done a day today. It&apos;s fine to continue, or to rest and come back tomorrow.</p>
        )}
      </section>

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

      <Link href="/journey" className="card flex items-center gap-4 p-4 transition-transform active:scale-[0.985]" aria-label={`Your quilt, ${done} of 30 explored`}>
        <Quilt done={doneDays} current={cur} animate={false} className="mini w-[6.2rem] shrink-0 !rounded-[0.7rem]" />
        <span className="flex-1">
          <span className="block font-display text-[1.5rem] leading-none">Your quilt</span>
          <span className="mt-1.5 block text-[14.5px] text-muted">{done} of 30 explored</span>
        </span>
        <IconArrow size={20} />
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/pause" className="flex min-h-44 flex-col justify-between rounded-[1.5rem] bg-[#21144f] p-4 text-[#fff6ec] transition-transform active:scale-[0.97]">
          <Pip mood="tender" className="size-16" />
          <span>
            <span className="block font-display text-[1.45rem] leading-none">Emergency Pause</span>
            <span className="mt-1.5 block text-[14px] leading-snug text-[#d9cff0]">Struggling right now? Take two minutes.</span>
          </span>
        </Link>
        <Link href={suggestion.href} className="flex min-h-44 flex-col justify-between rounded-[1.5rem] bg-[#ff9cc2] p-4 text-[#21123a] transition-transform active:scale-[0.97]">
          <suggestion.Icon size={40} />
          <span>
            <span className="block font-display text-[1.45rem] leading-none">{suggestion.title}</span>
            <span className="mt-1.5 block text-[14px] leading-snug">{suggestion.body}</span>
          </span>
        </Link>
      </div>

      <Link href="/guide" className="flex min-h-14 items-center justify-between rounded-[1.2rem] border-2 border-line-strong px-5 text-[15.5px] font-bold">
        Talk it through with your guide <IconArrow size={20} />
      </Link>

      {goal && (
        <section className="card p-5">
          <Eyebrow>Your goal</Eyebrow>
          <p className="mt-2 font-display text-xl">{goal.text}</p>
          <Link href="/me/goals" className="mt-2 inline-block text-[13.5px] font-semibold text-accent">See all goals</Link>
        </section>
      )}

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
