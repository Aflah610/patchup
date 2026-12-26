"use client";

import clsx from "clsx";
import { m } from "motion/react";
import { useState } from "react";
import { cloth } from "@/components/layout/cloth";
import { Button, Chip } from "@/components/ui";

export const moodScale = [
  { v: 1, label: "Really hard", hue: cloth.tomato },
  { v: 2, label: "Low", hue: cloth.pink },
  { v: 3, label: "Somewhere in between", hue: cloth.lilac },
  { v: 4, label: "Steady", hue: cloth.sky },
  { v: 5, label: "Good", hue: cloth.yellow },
];

const feelingOptions = [
  "Sad", "Lonely", "Anxious", "Angry", "Numb", "Confused", "Hopeful", "Relieved", "Ashamed", "Tired", "Restless", "Calm",
];

/** Five felt buttons, each cut a little differently, so mood never relies on colour alone. */
const shapes = [
  "M22 2 C34 2 42 9 42 22 C42 36 33 42 21 42 C9 42 2 34 2 22 C2 9 10 2 22 2Z",
  "M9 4 Q22 0 36 4 Q43 7 42 20 Q43 34 37 40 Q22 44 7 40 Q1 35 2 22 Q1 8 9 4Z",
  "M22 1 L38 6 L43 22 L38 38 L22 43 L6 38 L1 22 L6 6Z",
  "M22 2 A20 20 0 1 1 21.9 2Z",
  "M22 0 L27 5 L34 3.5 L36.5 10 L43 13 L41 20 L44 26 L38.5 31 L37 38 L30 38.5 L25 44 L19 40.5 L12 42 L9 35.5 L2 32.5 L4 25.5 L0 19 L6 14.5 L7.5 7 L15 6.5Z",
];

export function MoodFace({ v, size }: { v: number; size?: number }) {
  const mouth = ["M14 32 q8 -9 16 0", "M15 31 q7 -5 14 0", "M15 29.5 h14", "M15 27.5 q7 5 14 0", "M13 26 q9 11 18 0"][v - 1];
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" className={size ? undefined : "w-full"} aria-hidden>
      <path d={shapes[v - 1]} fill={moodScale[v - 1].hue} />
      <path d={v === 1 ? "M12.5 20.5 l5.5 -3.5 M31.5 20.5 l-5.5 -3.5" : "M16 17 v3.5 M28 17 v3.5"} stroke={cloth.ink} strokeWidth={v === 1 ? 2.8 : 3.8} strokeLinecap="round" />
      <path d={mouth} stroke={cloth.ink} strokeWidth="2.8" strokeLinecap="round" fill="none" />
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
      <h2 className="font-display text-[2rem] leading-[1]">{prompt}</h2>
      <div role="radiogroup" aria-label="How you feel" className="grid grid-cols-5 gap-2.5">
        {moodScale.map((option) => (
          <button
            key={option.v}
            role="radio"
            aria-checked={mood === option.v}
            aria-label={option.label}
            onClick={() => setMood(option.v)}
            className={clsx(
              "flex min-h-14 flex-col items-center justify-center rounded-full transition-opacity",
              mood && mood !== option.v ? "opacity-45" : "opacity-100",
            )}
          >
            <m.span animate={{ scale: mood === option.v ? 1.18 : 1, rotate: mood === option.v ? [0, -10, 8, 0] : 0 }} transition={{ duration: 0.4 }} className="block w-full">
              <MoodFace v={option.v} />
            </m.span>
          </button>
        ))}
      </div>
      <p className="-mt-2 h-5 text-center text-[15px] font-semibold" aria-live="polite">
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
