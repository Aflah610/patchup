"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { outline, stages } from "@/content/outline";
import type { JourneyDay } from "@/content/types";
import { ActivityRenderer } from "@/components/games";
import { useSession } from "@/components/layout/Providers";
import { CheckIn } from "@/components/session/CheckIn";
import { Button, ButtonLink, ErrorState, Eyebrow, Notice, ProgressDots, Spinner, TopBar, inputCls } from "@/components/ui";
import { IconCheck, IconLock } from "@/components/ui/icons";
import { addMood, api, completeDay, getGame, saveReflection, setDayStep } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";
import { dayAccess } from "@/lib/journey";

const STEP_NAMES = ["Check in", "Understand", "Activity", "Real world", "Reflect", "Done"];

type Load = { state: "loading" } | { state: "error"; message: string } | { state: "locked" } | { state: "ready"; day: JourneyDay };

export default function SessionPage() {
  const params = useParams<{ day: string }>();
  const n = Number(params.day);
  const router = useRouter();
  const { me } = useSession();
  const progress = useAppState((s) => s.progress);
  const sessionLength = useAppState((s) => s.prefs.sessionLength);
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [step, setStep] = useState<number>(() => Math.min(progress[n]?.status === "completed" ? 0 : progress[n]?.step ?? 0, 5));
  const [oneMinute, setOneMinute] = useState<boolean>(sessionLength === "one_minute" && progress[n]?.status !== "completed");
  const meta = outline.find((o) => o.day === n);
  const access = dayAccess(n, progress, !!me?.premium, brand.freeDays);

  const fetchDay = useCallback(async () => {
    setLoad({ state: "loading" });
    try {
      const res = await api<{ locked: boolean; day?: JourneyDay }>(`/api/journey/${n}`);
      if (res.locked || !res.day) setLoad({ state: "locked" });
      else setLoad({ state: "ready", day: res.day });
    } catch (e) {
      setLoad({ state: "error", message: e instanceof Error ? e.message : "Couldn't load this day." });
    }
  }, [n]);

  useEffect(() => {
    if (!meta) return;
    if (access === "upcoming") return;
    void fetchDay();
  }, [fetchDay, meta, access]);

  const goto = (s: number) => {
    setStep(s);
    if (s < 5) setDayStep(n, s, oneMinute);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!meta) {
    return <ErrorState message="That day doesn't exist." onRetry={() => router.push("/journey")} />;
  }

  if (access === "upcoming") {
    return (
      <div className="pt-4">
        <TopBar back="/journey" />
        <div className="card mt-6 p-6 text-center">
          <p className="font-display text-2xl">Day {n} is waiting for you</p>
          <p className="mt-2 text-muted">Days open one after another, whenever you&apos;re ready. There&apos;s no rush and no deadline.</p>
          <ButtonLink href={`/journey/${n - 1}`} className="mt-5">Go to Day {n - 1}</ButtonLink>
        </div>
      </div>
    );
  }

  if (access === "premium" || load.state === "locked") return <Paywall day={n} title={meta.title} />;

  if (load.state === "loading") return <div className="pt-24"><Spinner label={`Preparing Day ${n}`} /></div>;
  if (load.state === "error") return <div className="pt-24"><ErrorState message={load.message} onRetry={fetchDay} /></div>;

  const day = load.day;
  const stage = stages[day.week - 1];

  if (oneMinute) {
    return (
      <div className="pt-2">
        <TopBar back="/today" title={`Day ${n} · one minute`} />
        <OneMinute
          day={day}
          onFull={() => setOneMinute(false)}
          onDone={() => {
            completeDay(n, true);
            router.push(`/today?completed=${n}`);
          }}
        />
      </div>
    );
  }

  return (
    <div className="pt-2">
      <TopBar back="/today" title={`Day ${n}`} right={step < 5 ? <span className="pr-2 text-[12px] font-semibold text-faint">{STEP_NAMES[step]}</span> : undefined} />
      <div className="mb-6 flex items-center justify-between gap-3">
        <ProgressDots total={6} current={step} label={`Step ${step + 1} of 6`} />
        {step === 0 && progress[n]?.status !== "completed" && (
          <button onClick={() => setOneMinute(true)} className="text-[13px] font-semibold text-accent underline-offset-4 hover:underline">
            Hard day? 1-minute version
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {step === 0 && (
            <div>
              <Eyebrow className="mb-2" >{`Week ${day.week} · ${stage.name}`}</Eyebrow>
              <h1 className="mb-6 font-display text-[2.3rem] leading-[1.05]">{day.title}</h1>
              <CheckIn
                prompt={day.checkInPrompt}
                onSkip={() => goto(1)}
                onSubmit={(mood, feelings) => {
                  addMood(mood, feelings, "day", n);
                  goto(1);
                }}
              />
            </div>
          )}

          {step === 1 && (
            <article className="space-y-5">
              <Eyebrow>Today&apos;s idea</Eyebrow>
              <h2 className="font-display text-[2rem] leading-[1.1]">{day.learn.heading}</h2>
              <div className="space-y-4 text-[16.5px] leading-[1.7] text-text/90">
                {day.learn.body.map((p, i) => <p key={i}>{p}</p>)}
              </div>
              <p className="rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[13px] text-muted">
                <span className="font-semibold text-text">Draws on:</span> {day.learn.basedOn}. This is general self-help information, not personal medical advice.
              </p>
              <Button size="lg" block onClick={() => goto(2)}>Start the activity</Button>
            </article>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <Eyebrow>Activity · {meta.activityLabel}</Eyebrow>
                <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{day.activity.intro}</p>
              </div>
              <ActivityRenderer activity={day.activity} day={n} onComplete={() => goto(3)} />
              <div className="text-center">
                <Button variant="quiet" size="sm" onClick={() => goto(3)}>Skip this activity</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <Eyebrow>In real life</Eyebrow>
              <h2 className="font-display text-[2rem] leading-[1.1]">{day.realWorld.title}</h2>
              <p className="text-[16.5px] leading-[1.7] text-text/90">{day.realWorld.body}</p>
              <div className="card flex items-center gap-4 p-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sage/15 text-sage"><IconCheck /></span>
                <p className="text-[14.5px] text-muted">You don&apos;t have to do it right now. It&apos;s here when you&apos;re ready.</p>
              </div>
              <Button size="lg" block onClick={() => goto(4)}>Continue</Button>
            </div>
          )}

          {step === 4 && <Reflection day={day} onDone={() => goto(5)} />}

          {step === 5 && <Completion day={day} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Reflection({ day, onDone }: { day: JourneyDay; onDone: () => void }) {
  const saved = getGame<Record<string, { answers: string[] }>>("reflections", {})[day.day]?.answers ?? [];
  const [answers, setAnswers] = useState<string[]>(day.reflection.prompts.map((_, i) => saved[i] ?? ""));
  const hasText = answers.some((a) => a.trim());
  return (
    <div className="space-y-5">
      <Eyebrow>Optional reflection</Eyebrow>
      <h2 className="font-display text-[2rem] leading-[1.1]">A moment to notice</h2>
      <p className="text-[15px] text-muted">Write as much or as little as you like. Reflections are encrypted and only you can read them.</p>
      {day.reflection.prompts.map((p, i) => (
        <div key={i} className="space-y-2">
          <label htmlFor={`r${i}`} className="block text-[15px] font-semibold">{p}</label>
          <textarea
            id={`r${i}`}
            rows={3}
            maxLength={2000}
            value={answers[i]}
            onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
            className={inputCls + " resize-y leading-relaxed"}
          />
        </div>
      ))}
      <div className="flex gap-3">
        <Button variant="secondary" onClick={onDone}>Skip</Button>
        <Button
          block
          onClick={() => {
            if (hasText) saveReflection(day.day, answers);
            onDone();
          }}
        >
          {hasText ? "Save and finish" : "Finish"}
        </Button>
      </div>
    </div>
  );
}

function Completion({ day }: { day: JourneyDay }) {
  const router = useRouter();
  useEffect(() => {
    completeDay(day.day);
  }, [day.day]);
  return (
    <div className="flex flex-col items-center pt-6 text-center">
      <motion.svg width="150" height="150" viewBox="0 0 150 150" aria-hidden initial="h" animate="s">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <motion.circle
            key={i}
            cx={75 + Math.cos((i / 8) * Math.PI * 2) * 52}
            cy={75 + Math.sin((i / 8) * Math.PI * 2) * 52}
            r="3"
            fill="var(--champagne)"
            variants={{ h: { opacity: 0, scale: 0 }, s: { opacity: [0, 1, 0.5], scale: 1, transition: { delay: 0.3 + i * 0.06, duration: 0.8 } } }}
          />
        ))}
        <motion.circle cx="75" cy="75" r="38" fill="var(--accent)" opacity=".15" variants={{ h: { scale: 0 }, s: { scale: 1, transition: { type: "spring", stiffness: 120, damping: 12 } } }} />
        <motion.path
          d="M58 76l11 11 23-24"
          stroke="var(--accent)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          variants={{ h: { pathLength: 0 }, s: { pathLength: 1, transition: { delay: 0.25, duration: 0.6 } } }}
        />
      </motion.svg>
      <p className="mt-2 text-[13px] font-bold uppercase tracking-[0.16em] text-faint">Day {day.day} complete</p>
      <h2 className="mt-3 font-display text-[2.1rem] leading-[1.1]">{day.completion}</h2>
      <p className="mt-4 max-w-sm text-[15px] text-muted">
        {day.day < brand.totalDays ? "The next day is open whenever you feel ready, whether that's tomorrow or later. Resting counts too." : "Your journey continues beyond these 30 days, at your own pace."}
      </p>
      <div className="mt-8 w-full space-y-3">
        <Button size="lg" block onClick={() => router.push("/today")}>Back to Today</Button>
        <ButtonLink href="/journey" variant="secondary" block>See your journey</ButtonLink>
      </div>
    </div>
  );
}

function OneMinute({ day, onDone, onFull }: { day: JourneyDay; onDone: () => void; onFull: () => void }) {
  const [i, setI] = useState(0);
  const steps = day.oneMinute.steps;
  return (
    <div className="space-y-6 pt-4">
      <Eyebrow>One-minute version</Eyebrow>
      <h1 className="font-display text-[2.2rem] leading-[1.08]">{day.oneMinute.title}</h1>
      <p className="text-muted">Some days, this is enough. It still counts.</p>
      <ol className="space-y-3">
        {steps.map((s, idx) => (
          <motion.li
            key={idx}
            animate={{ opacity: idx <= i ? 1 : 0.35 }}
            className="card flex items-center gap-4 p-4"
          >
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-bold ${idx < i ? "bg-sage/20 text-sage" : "bg-surface-3 text-muted"}`}>
              {idx < i ? <IconCheck size={18} /> : idx + 1}
            </span>
            <span className="text-[16px]">{s}</span>
          </motion.li>
        ))}
      </ol>
      {i < steps.length ? (
        <Button size="lg" block onClick={() => setI(i + 1)}>{i === 0 ? "Start" : "Done, next"}</Button>
      ) : (
        <Button size="lg" block onClick={onDone}>Mark Day {day.day} done</Button>
      )}
      <button onClick={onFull} className="block w-full text-center text-[14px] font-semibold text-muted underline-offset-4 hover:underline">
        Switch to the full session
      </button>
    </div>
  );
}

function Paywall({ day, title }: { day: number; title: string }) {
  return (
    <div className="pt-2">
      <TopBar back="/journey" />
      <div className="card mt-4 overflow-hidden p-6">
        <span className="grid size-12 place-items-center rounded-full bg-accent/15 text-accent"><IconLock /></span>
        <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.14em] text-faint">Day {day}</p>
        <h1 className="mt-1 font-display text-[2rem] leading-[1.1]">{title}</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
          You&apos;ve finished the free days. {brand.product.name} unlocks the remaining {brand.totalDays - brand.freeDays} days, all eight mini-games, Night Comfort and unsent letters, for a single {brand.product.priceLabel} payment. There&apos;s no subscription.
        </p>
        <ButtonLink href="/unlock" size="lg" block className="mt-6">See what&apos;s included</ButtonLink>
        <div className="mt-4">
          <Notice>Emergency Pause, your journal, boundary tracker, setback support and crisis resources stay free, always.</Notice>
        </div>
      </div>
    </div>
  );
}
