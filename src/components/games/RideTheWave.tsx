"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Chip } from "@/components/ui";
import { addBoundaryEvent, logSession } from "@/lib/client/actions";
import { helpfulAlternatives } from "@/content/support";
import { DoneBar, Stage, type GameProps } from "./common";

const IN = 4;
const OUT = 6;

/** Non-breathing alternative: a 5-4-3-2-1 senses walk the user steps through at their own pace. */
const GROUND_STEPS = [
  "Name five things you can see right now.",
  "Notice four things you can touch: your clothes, the chair, the floor.",
  "Listen for three sounds, near or far.",
  "Find two things you can smell, or two scents you like.",
  "Notice one thing you can taste, or take a sip of water.",
];

/** Breathing pacer: returns phase and progress (0..1) within it. */
function useBreath(running: boolean) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    const start = performance.now() - t * 1000;
    let raf = 0;
    const tick = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  const cycle = IN + OUT;
  const within = t % cycle;
  const phase = within < IN ? "in" : "out";
  const p = phase === "in" ? within / IN : (within - IN) / OUT;
  return { t, phase, p, breaths: Math.floor(t / cycle) };
}

function wavePath(amp: number, offset: number, w = 340, h = 200, base = 120) {
  const pts: string[] = [];
  for (let x = 0; x <= w; x += 6) {
    const y = base - amp * Math.sin((x / w) * Math.PI * 2 + offset) * Math.exp(-(((x - w / 2) / (w / 2.2)) ** 2));
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${h} L${pts.join(" L")} L${w},${h} Z`;
}

/**
 * Ride the Wave (urge surfing). The wave's height follows the user's own
 * ratings, never a script that pretends the urge must shrink.
 */
export function RideTheWave({
  day,
  onComplete,
  triggers,
  compact,
}: GameProps & { triggers?: string[]; compact?: boolean }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"setup" | "ride" | "check" | "choose" | "done">("setup");
  const [trigger, setTrigger] = useState<string | null>(null);
  const [intensity, setIntensity] = useState(7);
  const [history, setHistory] = useState<number[]>([]);
  const [rounds, setRounds] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [mode, setMode] = useState<"breathe" | "ground">("breathe");
  const [groundStep, setGroundStep] = useState(0);
  const breath = useBreath(phase === "ride" && mode === "breathe");
  const amp = 14 + intensity * 7.5;
  const offset = useRef(0);
  const [, force] = useState(0);

  // Advance the wave's motion slowly (paused under reduced motion).
  useEffect(() => {
    if (reduce || phase === "done") return;
    let raf = 0;
    const tick = () => {
      offset.current += phase === "ride" ? 0.012 : 0.004;
      force((x) => x + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce, phase]);

  // After three breaths, pause to check in.
  useEffect(() => {
    if (phase === "ride" && mode === "breathe" && breath.breaths >= 3) setPhase("check");
  }, [phase, mode, breath.breaths]);

  function startRide() {
    setGroundStep(0);
    setPhase("ride");
  }

  const scale = phase === "ride" && mode === "ground" ? 0.85 + groundStep * 0.03 : phase === "ride" ? (breath.phase === "in" ? 0.7 + 0.3 * breath.p : 1 - 0.3 * breath.p) : 0.85;
  const guidance = useMemo(() => {
    const lines = [
      "Notice where you feel it in your body.",
      "You don't have to act on it. Just watch it.",
      "Let your shoulders drop a little.",
      "Waves rise. Waves fall. You're still here.",
    ];
    return lines[(rounds + Math.floor(breath.t / 10)) % lines.length];
  }, [rounds, breath.t]);

  function rate(v: number) {
    setHistory((h) => [...h, intensity]);
    setIntensity(v);
    setRounds((r) => r + 1);
  }

  function finish() {
    logSession("ride-the-wave", day);
    if (choice && choice !== "I still want to reach out") addBoundaryEvent("urge_managed", choice);
    setPhase("done");
    onComplete();
  }

  return (
    <Stage className="p-0">
      <div className="relative h-[220px] w-full overflow-hidden bg-surface-2">
        <svg viewBox="0 0 340 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={wavePath(amp * 0.6, offset.current * 1.3 + 1)} fill="var(--lavender)" opacity=".14" />
          <path d={wavePath(amp, offset.current)} fill="var(--lavender)" opacity=".28" />
          <path d={wavePath(amp * 0.8, offset.current + 2, 340, 200, 140)} fill="var(--rose)" opacity=".18" />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <motion.div
            animate={{ scale }}
            transition={{ duration: 0.3, ease: "linear" }}
            className="grid size-24 place-items-center rounded-full border border-line-strong bg-bg/60"
            aria-hidden
          >
            <span className="text-[13px] font-semibold text-text">
              {phase === "ride" && mode === "ground" ? `${5 - groundStep}` : phase === "ride" ? (breath.phase === "in" ? "Breathe in" : "Breathe out") : `${intensity}/10`}
            </span>
          </motion.div>
        </div>
        <p className="sr-only" aria-live="polite">
          {phase === "ride" && mode === "breathe" ? (breath.phase === "in" ? "Breathe in for four" : "Breathe out for six") : ""}
        </p>
      </div>

      <div className="space-y-5 p-5">
        {phase === "setup" && (
          <>
            {triggers && (
              <div>
                <p className="mb-2 text-[14px] font-semibold">Choose a familiar moment (optional)</p>
                <div className="flex flex-wrap gap-2">
                  {triggers.map((t) => (
                    <Chip key={t} selected={trigger === t} onClick={() => setTrigger(trigger === t ? null : t)}>{t}</Chip>
                  ))}
                </div>
                {trigger && <p className="mt-3 text-[14.5px] italic text-muted">Imagine it: {trigger.toLowerCase()}. Let the feeling arrive.</p>}
              </div>
            )}
            <div>
              <label htmlFor="intensity" className="flex justify-between text-[14px] font-semibold">
                <span>How strong is the urge or feeling?</span>
                <span className="text-accent">{intensity}/10</span>
              </label>
              <input
                id="intensity"
                type="range"
                min={1}
                max={10}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="mt-3 w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <p className="mb-2 text-[14px] font-semibold">How do you want to ride it?</p>
              <div className="flex flex-wrap gap-2">
                <Chip selected={mode === "breathe"} onClick={() => setMode("breathe")}>Slow breathing</Chip>
                <Chip selected={mode === "ground"} onClick={() => setMode("ground")}>Grounding, no breathing</Chip>
              </div>
              {mode === "ground" && <p className="mt-2 text-[13px] text-muted">If breathing exercises make you more anxious, use your senses instead. Go at your own pace.</p>}
            </div>
            <Button size="lg" block onClick={startRide}>Start riding the wave</Button>
          </>
        )}

        {phase === "ride" && mode === "ground" && (
          <div className="space-y-4 text-center">
            <p className="font-display text-xl">{GROUND_STEPS[groundStep]}</p>
            <p className="text-[13px] text-faint">Step {groundStep + 1} of {GROUND_STEPS.length}. Take as long as you need.</p>
            <div className="flex justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => (groundStep < GROUND_STEPS.length - 1 ? setGroundStep(groundStep + 1) : setPhase("check"))}>
                {groundStep < GROUND_STEPS.length - 1 ? "Next" : "I'm ready to check in"}
              </Button>
              {groundStep < GROUND_STEPS.length - 1 && <Button variant="quiet" size="sm" onClick={() => setPhase("check")}>Check in now</Button>}
            </div>
          </div>
        )}

        {phase === "ride" && mode === "breathe" && (
          <div className="space-y-4 text-center">
            <p className="font-display text-xl">{guidance}</p>
            <p className="text-[13px] text-faint">In for {IN}, out for {OUT}. Breath {Math.min(breath.breaths + 1, 3)} of 3</p>
            <Button variant="secondary" size="sm" onClick={() => setPhase("check")}>I&apos;m ready to check in</Button>
          </div>
        )}

        {phase === "check" && (
          <div className="space-y-4">
            <p className="font-display text-xl">How does the wave feel now?</p>
            <p className="text-[14px] text-muted">It&apos;s okay if it hasn&apos;t changed. Sometimes waves take a while.</p>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="secondary" onClick={() => { rate(Math.max(1, intensity - 2)); setGroundStep(0); setPhase(rounds >= 2 ? "choose" : "ride"); }}>Smaller</Button>
              <Button variant="secondary" onClick={() => { rate(intensity); setGroundStep(0); setPhase(rounds >= 2 ? "choose" : "ride"); }}>Same</Button>
              <Button variant="secondary" onClick={() => { rate(Math.min(10, intensity + 1)); setGroundStep(0); setPhase(rounds >= 2 ? "choose" : "ride"); }}>Bigger</Button>
            </div>
            <Button variant="quiet" block onClick={() => setPhase("choose")}>I&apos;m done riding for now</Button>
          </div>
        )}

        {(phase === "choose" || phase === "done") && (
          <div className="space-y-4">
            <p className="font-display text-xl">You stayed with it. What would help next?</p>
            {history.length > 0 && (
              <p className="text-[13.5px] text-muted">
                You started at {history[0]}/10 and you&apos;re at {intensity}/10 now.{" "}
                {intensity < history[0] ? "The wave eased a little." : "The feeling is still strong, and that's okay. Choosing your next step is still yours."}
              </p>
            )}
            <div className="grid gap-2">
              {[...helpfulAlternatives, "I still want to reach out"].map((a) => (
                <Chip key={a} selected={choice === a} onClick={() => setChoice(a)} className="justify-start text-left">{a}</Chip>
              ))}
            </div>
            {choice === "I still want to reach out" && (
              <p className="rounded-md bg-surface-2 p-3 text-[13.5px] text-muted">
                That&apos;s honest. If you decide to, you could wait 20 minutes first, or write it as an unsent letter and see how it feels.
              </p>
            )}
            {!compact && <DoneBar onClick={finish} disabled={!choice || phase === "done"} label={phase === "done" ? "Saved" : "Continue"} />}
            {compact && <DoneBar onClick={finish} disabled={!choice} label="Done" />}
          </div>
        )}
      </div>
    </Stage>
  );
}
