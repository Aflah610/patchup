"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { ScenarioSet } from "@/content/types";
import { Button } from "@/components/ui";
import { logSession } from "@/lib/client/actions";
import { DoneBar, Stage, lensStyle, type GameProps } from "./common";

/**
 * Choose Your Next Step: branching scenarios where users explore several
 * responses and their possible consequences. No choice is scored as wrong.
 */
export function NextStep({ set, day, onComplete }: GameProps & { set: ScenarioSet }) {
  const [idx, setIdx] = useState(0);
  const [explored, setExplored] = useState<Record<string, string[]>>({});
  const [current, setCurrent] = useState<string | null>(null);
  const sc = set.scenarios[idx];
  const done = idx >= set.scenarios.length;
  const choice = sc?.choices.find((c) => c.id === current);
  const seen = sc ? explored[sc.id] ?? [] : [];

  function pick(id: string) {
    setCurrent(id);
    setExplored((e) => ({ ...e, [sc.id]: [...new Set([...(e[sc.id] ?? []), id])] }));
  }

  return (
    <Stage className="space-y-5">
      {!done && (
        <div className="flex items-center gap-2" aria-hidden>
          {set.scenarios.map((s, i) => (
            <span key={s.id} className={clsx("h-1 flex-1 rounded-full", i < idx ? "bg-accent/60" : i === idx ? "bg-accent" : "bg-line-strong")} />
          ))}
        </div>
      )}
      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={sc.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-faint">Scenario {idx + 1} of {set.scenarios.length} · {sc.title}</p>
            <div className="rounded-3xl bg-surface-2 p-5">
              <p className="font-display text-[1.35rem] leading-snug">{sc.situation}</p>
              <p className="mt-3 text-[14px] text-muted"><span className="font-semibold text-text">You might feel:</span> {sc.feeling}</p>
            </div>
            <div className="space-y-2" role="group" aria-label="Possible responses">
              {sc.choices.map((c) => (
                <button
                  key={c.id}
                  onClick={() => pick(c.id)}
                  aria-pressed={current === c.id}
                  className={clsx(
                    "flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[15px] transition-all",
                    current === c.id ? "border-accent bg-accent/10" : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <span className={clsx("size-2 shrink-0 rounded-full", seen.includes(c.id) ? "bg-accent" : "bg-line-strong")} />
                  {c.label}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {choice && (
                <motion.div key={choice.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-2 rounded-2xl border border-line p-4" role="status">
                  <span className={clsx("inline-block rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold", lensStyle[choice.lens].cls)}>{lensStyle[choice.lens].label}</span>
                  <p className="text-[15px] leading-relaxed">{choice.outcome}</p>
                </motion.div>
              )}
            </AnimatePresence>
            {seen.length > 0 && (
              <div className="space-y-3">
                {seen.length < sc.choices.length && <p className="text-center text-[13px] text-faint">Try another path to compare, or move on.</p>}
                <div className="rounded-2xl bg-sage/10 p-4 text-[14.5px] leading-relaxed"><span className="font-semibold">Worth remembering:</span> {sc.takeaway}</div>
                <Button block onClick={() => { setIdx(idx + 1); setCurrent(null); }}>{idx + 1 < set.scenarios.length ? "Next situation" : "Finish"}</Button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <p className="font-display text-2xl">You explored {Object.values(explored).flat().length} paths.</p>
            <p className="text-[15px] leading-relaxed text-muted">Every situation and relationship is different. Choosing in advance, while calm, can make hard moments a little easier.</p>
            <ul className="space-y-2">
              {set.scenarios.map((s) => <li key={s.id} className="rounded-2xl bg-surface-2 p-3 text-[14px]">{s.takeaway}</li>)}
            </ul>
            <DoneBar onClick={() => { logSession(`next-step:${set.id}`, day); onComplete(); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </Stage>
  );
}
