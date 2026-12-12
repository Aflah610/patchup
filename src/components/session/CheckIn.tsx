"use client";

import clsx from "clsx";
import { m } from "motion/react";
import { useState } from "react";
import { Button, Chip } from "@/components/ui";

export const moodScale = [
  { v: 1, label: "Really hard", hue: "var(--rose)" },
  { v: 2, label: "Low", hue: "color-mix(in oklab, var(--rose) 60%, var(--lavender))" },
  { v: 3, label: "Somewhere in between", hue: "var(--lavender)" },
  { v: 4, label: "Steady", hue: "color-mix(in oklab, var(--lavender) 50%, var(--sage))" },
  { v: 5, label: "Good", hue: "var(--sage)" },
];

const feelingOptions = [
  "Sad", "Lonely", "Anxious", "Angry", "Numb", "Confused", "Hopeful", "Relieved", "Ashamed", "Tired", "Restless", "Calm",
];

export function MoodFace({ v, size = 44 }: { v: number; size?: number }) {
  const curve = { 1: "M15 31c3-4 11-4 14 0", 2: "M15 30c3-2 11-2 14 0", 3: "M15 29h14", 4: "M15 28c3 2 11 2 14 0", 5: "M14 27c3 5 13 5 16 0" }[v];
  const c = moodScale[v - 1].hue;
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r="20" fill={c} opacity=".18" />
      <circle cx="22" cy="22" r="20" fill="none" stroke={c} strokeWidth="1.5" />
      <circle cx="16" cy="19" r="1.8" fill="var(--text)" />
      <circle cx="28" cy="19" r="1.8" fill="var(--text)" />
      <path d={curve} stroke="var(--text)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function CheckIn({
  prompt,
  onSubmit,
  onSkip,
  submitLabel = "Continue",
}: {
  prompt: string;
  onSubmit: (mood: number, feelings: string[]) => void;
  onSkip?: () => void;
  submitLabel?: string;
}) {
  const [mood, setMood] = useState<number | null>(null);
  const [feelings, setFeelings] = useState<string[]>([]);
  return (
    <div className="space-y-6">
      <h2 className="font-display text-[1.75rem] leading-tight">{prompt}</h2>
      <div role="radiogroup" aria-label="How you feel" className="grid grid-cols-5 gap-2">
        {moodScale.map((option) => (
          <button
            key={option.v}
            role="radio"
            aria-checked={mood === option.v}
            aria-label={option.label}
            onClick={() => setMood(option.v)}
            className={clsx(
              "flex flex-col items-center gap-1.5 rounded-md border py-3 transition-all",
              mood === option.v ? "border-accent bg-accent/10" : "border-transparent hover:bg-surface-2",
            )}
          >
            <m.span animate={{ scale: mood === option.v ? 1.12 : 1 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
              <MoodFace v={option.v} />
            </m.span>
          </button>
        ))}
      </div>
      <p className="-mt-2 h-5 text-center text-[14px] font-medium text-muted" aria-live="polite">
        {mood ? moodScale[mood - 1].label : "Tap the face that fits best"}
      </p>
      <div>
        <p className="mb-2.5 text-[13px] font-semibold text-muted">Any words that fit? (optional)</p>
        <div className="flex flex-wrap gap-2">
          {feelingOptions.map((f) => (
            <Chip key={f} selected={feelings.includes(f)} onClick={() => setFeelings((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x, f]))}>
              {f}
            </Chip>
          ))}
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        {onSkip && (
          <Button variant="secondary" onClick={onSkip}>
            Skip
          </Button>
        )}
        <Button block disabled={!mood} onClick={() => mood && onSubmit(mood, feelings)}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
