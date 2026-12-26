"use client";

import clsx from "clsx";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { pauseStruggles, type PauseStruggle } from "@/content/support";
import { RideTheWave } from "@/components/games/RideTheWave";
import { Pip } from "@/components/layout/Art";
import { cloth } from "@/components/layout/cloth";
import { useSession } from "@/components/layout/Providers";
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
  const open = phase === "in";
  const ease = { duration: open ? 4 : 6, ease: "easeInOut" as const };
  return (
    <div className="flex flex-col items-center py-2">
      <div className="relative grid aspect-square w-full max-w-[21rem] place-items-center">
        {/* A cloth flower that opens as you breathe in and folds as you breathe out. */}
        {([[10, 100, cloth.tomato, 0.52], [8, 78, cloth.pink, 0.6], [6, 56, cloth.yellow, 0.7]] as const).map(([n, len, fill, shut], ring) => (
          <m.svg key={ring} viewBox="-110 -110 220 220" className="absolute inset-0 size-full" aria-hidden initial={{ scale: shut, rotate: 0 }} animate={{ scale: open ? 1 : shut, rotate: open ? (ring % 2 ? -18 : 18) : 0 }} transition={ease}>
            {Array.from({ length: n }, (_, i) => (
              <g key={i} transform={`rotate(${(360 / n) * i})`}>
                <path d={`M0 0 C${-len * 0.42} ${-len * 0.4} ${-len * 0.3} ${-len} 0 ${-len} C${len * 0.3} ${-len} ${len * 0.42} ${-len * 0.4} 0 0Z`} fill={fill} stroke="#21144f" strokeWidth="1.5" />
                <path d={`M0 ${-len * 0.5} V${-len * 0.86}`} stroke="#21144f" strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />
              </g>
            ))}
          </m.svg>
        ))}
        <div className="relative grid size-32 place-items-center rounded-full bg-[#fff6ec] text-[#21123a]">
          <p className="max-w-24 text-center font-display text-[1.6rem] leading-[0.95]" aria-live="polite">{open ? "Breathe in" : "Breathe out"}</p>
        </div>
      </div>
      <p className="mt-3 text-[15px] font-semibold text-muted">{count} {count === 1 ? "breath" : "breaths"}. In for 4, out for 6.</p>
    </div>
  );
}

function Senses() {
  const steps = ["5 things you can see", "4 things you can touch", "3 things you can hear", "2 things you can smell", "1 slow breath"];
  const [i, setI] = useState(0);
  return (
    <div className="space-y-3 py-4">
      {steps.map((s, idx) => (
        <m.button key={s} onClick={() => setI(idx + 1)} animate={{ opacity: idx <= i ? 1 : 0.35 }} className={clsx("flex w-full items-center gap-3 rounded-md border p-4 text-left text-[16px]", idx < i ? "border-sage/40 bg-sage/10" : "border-line bg-surface")}>
          <span className="font-display text-2xl text-lavender">{5 - idx}</span>{s}
        </m.button>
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
    <div data-ground="night" className="relative z-10 mx-auto min-h-dvh max-w-[480px] px-5 pb-16">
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
          <m.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
            <div>
              <Pip mood="tender" className="-ml-1 size-24" />
              <h1 className="mt-2 font-display text-[2.9rem] leading-[0.95]">You paused. That matters.</h1>
              <p className="mt-2 text-[15.5px] text-muted">What are you struggling with right now?</p>
            </div>
            <div className="grid gap-2.5">
              {pauseStruggles.map((p) => (
                <button key={p.id} onClick={() => { setS(p); setStep(0); setNeed(null); setNextStep(null); }} className="min-h-14 rounded-md bg-surface px-5 text-left text-[16.5px] font-semibold transition-colors hover:bg-surface-2">
                  {p.label}
                </button>
              ))}
            </div>
          </m.div>
        ) : (
          <m.div key={s.id + step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            {step === 0 && (
              <>
                <p className="text-[13px] font-semibold text-faint">{s.label}</p>
                <h1 className="font-display text-[2.6rem] leading-[1]">{s.acknowledge}</h1>
                <Button size="lg" block onClick={() => setStep(1)}>Let&apos;s steady things first</Button>
                <Button variant="quiet" block onClick={() => setStep(2)}>Skip the grounding</Button>
              </>
            )}
            {step === 1 && (
              <>
                <h2 className="font-display text-[2.1rem] leading-[1]">{s.grounding === "senses" ? "Come back to the room" : s.grounding === "wave" ? "Ride this wave" : "Breathe with the flower"}</h2>
                {s.grounding === "breath" && <Breath />}
                {s.grounding === "senses" && <Senses />}
                {s.grounding === "wave" && <RideTheWave day={null} compact onComplete={() => setStep(2)} />}
                {s.grounding !== "wave" && <Button size="lg" block onClick={() => setStep(2)}>Continue</Button>}
              </>
            )}
            {step === 2 && (
              <>
                <h2 className="font-display text-[2.1rem] leading-[1]">What do you need most right now?</h2>
                <div className="flex flex-wrap gap-2">{s.needs.map((n) => <Chip key={n} selected={need === n} onClick={() => setNeed(n)}>{n}</Chip>)}</div>
                <Button size="lg" block disabled={!need} onClick={() => setStep(3)}>Continue</Button>
              </>
            )}
            {step === 3 && (
              <>
                <h2 className="font-display text-[2.1rem] leading-[1]">One small next step</h2>
                <p className="text-[15px] text-muted">You need {need?.toLowerCase()}. Here are a few options. Pick one.</p>
                <div className="grid gap-2">
                  {s.nextSteps.map((n) => (
                    <button key={n} onClick={() => setNextStep(n)} aria-pressed={nextStep === n} className={clsx("min-h-12 rounded-md border-2 px-4 py-3 text-left text-[15px]", nextStep === n ? "border-accent bg-accent/15" : "border-transparent bg-surface")}>{n}</button>
                  ))}
                </div>
                {nextStep?.includes("unsent letter") && <Link href={me?.premium ? "/support/letters" : "/support/journal"} className="block text-[14px] font-semibold text-accent underline">Open {me?.premium ? "the Post Office" : "your journal"}</Link>}
                <Button size="lg" block disabled={!nextStep} onClick={() => { finish(); setStep(4); }}>I&apos;ll do that</Button>
              </>
            )}
            {step === 4 && (
              <>
                <h2 className="font-display text-[2.6rem] leading-[1]">You got through this moment.</h2>
                <p className="text-[15.5px] text-muted">That&apos;s real. If the feeling comes back, you can come back here as many times as you need.</p>
                {!followSet ? (
                  <Button variant="secondary" block onClick={() => { localStorage.setItem(FOLLOW, String(Date.now() + 30 * 60_000)); setFollowSet(true); }}>Ask me how I&apos;m doing in 30 minutes</Button>
                ) : (
                  <p role="status" className="text-center text-[14px] text-sage">We&apos;ll ask next time you open Emergency Pause.</p>
                )}
                <Link href={signedIn ? "/today" : "/"} className="inline-flex min-h-12 w-full items-center justify-center rounded-md bg-button font-bold text-button-ink">Done</Link>
              </>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
