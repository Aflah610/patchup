"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { pauseStruggles, type PauseStruggle } from "@/content/support";
import { RideTheWave } from "@/components/games/RideTheWave";
import { useSession } from "@/components/layout/Providers";
import { CrisisCard } from "@/components/session/Crisis";
import { Button, Chip } from "@/components/ui";
import { IconBack, IconClose } from "@/components/ui/icons";
import { addBoundaryEvent, addMood } from "@/lib/client/actions";

const FOLLOW = "patchup.pause.followup";

function Breath() {
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [count, setCount] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      setPhase((p) => (p === "in" ? "out" : "in"));
      if (phase === "out") setCount((c) => c + 1);
    }, phase === "in" ? 4000 : 6000);
    return () => clearTimeout(t);
  }, [phase]);
  return (
    <div className="flex flex-col items-center py-6">
      <div className="relative grid size-56 place-items-center">
        <motion.div className="absolute inset-0 rounded-full bg-lavender/15" animate={{ scale: phase === "in" ? 1 : 0.55 }} transition={{ duration: phase === "in" ? 4 : 6, ease: "easeInOut" }} />
        <motion.div className="absolute inset-8 rounded-full bg-lavender/20" animate={{ scale: phase === "in" ? 1 : 0.6 }} transition={{ duration: phase === "in" ? 4 : 6, ease: "easeInOut" }} />
        <p className="relative font-display text-2xl" aria-live="polite">{phase === "in" ? "Breathe in" : "Breathe out"}</p>
      </div>
      <p className="mt-4 text-[14px] text-muted">{count} {count === 1 ? "breath" : "breaths"} · In for 4, out for 6</p>
    </div>
  );
}

function Senses() {
  const steps = ["5 things you can see", "4 things you can touch", "3 things you can hear", "2 things you can smell", "1 slow breath"];
  const [i, setI] = useState(0);
  return (
    <div className="space-y-3 py-4">
      {steps.map((s, idx) => (
        <motion.button key={s} onClick={() => setI(idx + 1)} animate={{ opacity: idx <= i ? 1 : 0.35 }} className={clsx("flex w-full items-center gap-3 rounded-2xl border p-4 text-left text-[16px]", idx < i ? "border-sage/40 bg-sage/10" : "border-line bg-surface")}>
          <span className="font-display text-2xl text-lavender">{5 - idx}</span>{s}
        </motion.button>
      ))}
      <p className="text-center text-[13px] text-faint">Tap each one as you notice them.</p>
    </div>
  );
}

export default function PausePage() {
  const { me } = useSession();
  const signedIn = !!me?.user;
  const [s, setS] = useState<PauseStruggle | null>(null);
  const [step, setStep] = useState(0);
  const [need, setNeed] = useState<string | null>(null);
  const [nextStep, setNextStep] = useState<string | null>(null);
  const [followDue, setFollowDue] = useState(false);
  const [followSet, setFollowSet] = useState(false);

  useEffect(() => {
    const f = Number(localStorage.getItem(FOLLOW) ?? 0);
    if (f && Date.now() > f) setFollowDue(true);
  }, []);

  function finish() {
    if (signedIn && s && ["text", "checking", "miss"].includes(s.id) && nextStep) addBoundaryEvent("urge_managed", nextStep);
  }

  return (
    <div className="relative z-10 mx-auto min-h-dvh max-w-[480px] px-5 pb-16">
      <div className="flex min-h-16 items-center justify-between">
        {s ? (
          <button onClick={() => (step === 0 ? setS(null) : setStep(step - 1))} aria-label="Back" className="grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2"><IconBack /></button>
        ) : <span />}
        <Link href={signedIn ? "/today" : "/"} aria-label="Close Emergency Pause" className="grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2"><IconClose /></Link>
      </div>

      {followDue && !s && (
        <div className="card mb-5 space-y-3 p-5">
          <p className="font-display text-xl">How are you feeling now?</p>
          <div className="flex flex-wrap gap-2">
            {["Better", "About the same", "Worse"].map((x, i) => (
              <Chip key={x} onClick={() => { if (signedIn) addMood([4, 3, 2][i], [], "pause"); localStorage.removeItem(FOLLOW); setFollowDue(false); }}>{x}</Chip>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {!s ? (
          <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
            <div>
              <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-rose">Emergency Pause</p>
              <h1 className="mt-2 font-display text-[2.3rem] leading-[1.05]">You paused. That matters.</h1>
              <p className="mt-2 text-[15.5px] text-muted">What are you struggling with right now?</p>
            </div>
            <div className="grid gap-2.5">
              {pauseStruggles.map((p) => (
                <button key={p.id} onClick={() => { setS(p); setStep(0); setNeed(null); setNextStep(null); }} className="min-h-14 rounded-2xl border border-line bg-surface px-5 text-left text-[16px] font-semibold transition-colors hover:border-rose/50">
                  {p.label}
                </button>
              ))}
            </div>
            <CrisisCard compact />
          </motion.div>
        ) : (
          <motion.div key={s.id + step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            {step === 0 && (
              <>
                <p className="text-[13px] font-semibold text-faint">{s.label}</p>
                <h1 className="font-display text-[2rem] leading-[1.15]">{s.acknowledge}</h1>
                <Button size="lg" block onClick={() => setStep(1)}>Let&apos;s steady things first</Button>
                <Button variant="quiet" block onClick={() => setStep(2)}>Skip the grounding</Button>
              </>
            )}
            {step === 1 && (
              <>
                <h2 className="font-display text-2xl">{s.grounding === "senses" ? "Come back to the room" : s.grounding === "wave" ? "Ride this wave" : "Breathe with the circle"}</h2>
                {s.grounding === "breath" && <Breath />}
                {s.grounding === "senses" && <Senses />}
                {s.grounding === "wave" && <RideTheWave day={null} compact onComplete={() => setStep(2)} />}
                {s.grounding !== "wave" && <Button size="lg" block onClick={() => setStep(2)}>Continue</Button>}
              </>
            )}
            {step === 2 && (
              <>
                <h2 className="font-display text-2xl">What do you need most right now?</h2>
                <div className="flex flex-wrap gap-2">{s.needs.map((n) => <Chip key={n} selected={need === n} onClick={() => setNeed(n)}>{n}</Chip>)}</div>
                <Button size="lg" block disabled={!need} onClick={() => setStep(3)}>Continue</Button>
              </>
            )}
            {step === 3 && (
              <>
                <h2 className="font-display text-2xl">One small next step</h2>
                <p className="text-[15px] text-muted">You need {need?.toLowerCase()}. Here are a few options. Pick one.</p>
                <div className="grid gap-2">
                  {s.nextSteps.map((n) => (
                    <button key={n} onClick={() => setNextStep(n)} aria-pressed={nextStep === n} className={clsx("min-h-12 rounded-2xl border px-4 py-3 text-left text-[15px]", nextStep === n ? "border-accent bg-accent/10" : "border-line bg-surface")}>{n}</button>
                  ))}
                </div>
                {nextStep?.includes("unsent letter") && <Link href={me?.premium ? "/support/letters" : "/support/journal"} className="block text-[14px] font-semibold text-accent underline">Open {me?.premium ? "the Post Office" : "your journal"}</Link>}
                {nextStep?.includes("988") && <a href="tel:988" className="block text-[15px] font-semibold text-rose underline">Call 988 now</a>}
                <Button size="lg" block disabled={!nextStep} onClick={() => { finish(); setStep(4); }}>I&apos;ll do that</Button>
              </>
            )}
            {step === 4 && (
              <>
                <h2 className="font-display text-[2rem] leading-tight">You got through this moment.</h2>
                <p className="text-[15.5px] text-muted">That&apos;s real. If the feeling comes back, you can come back here as many times as you need.</p>
                {!followSet ? (
                  <Button variant="secondary" block onClick={() => { localStorage.setItem(FOLLOW, String(Date.now() + 30 * 60_000)); setFollowSet(true); }}>Ask me how I&apos;m doing in 30 minutes</Button>
                ) : (
                  <p role="status" className="text-center text-[14px] text-sage">We&apos;ll ask next time you open Emergency Pause.</p>
                )}
                <Link href={signedIn ? "/today" : "/"} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent font-semibold text-accent-ink">Done</Link>
                <CrisisCard compact />
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
