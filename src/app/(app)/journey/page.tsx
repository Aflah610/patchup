"use client";

import clsx from "clsx";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { brand } from "@/config/brand";
import { outline, stages } from "@/content/outline";
import { useSession } from "@/components/layout/Providers";
import { EmptyState, Eyebrow, Title } from "@/components/ui";
import { IconCheck, IconLock } from "@/components/ui/icons";
import { useAppState } from "@/lib/client/store";
import { completedDays, currentDay, dayAccess } from "@/lib/journey";

export default function JourneyPage() {
  const { me } = useSession();
  const progress = useAppState((s) => s.progress);
  const reflections = useAppState((s) => (s.games.reflections as Record<string, { answers: string[]; savedAt: string }>) ?? {});
  const [tab, setTab] = useState<"map" | "reflections">("map");
  const cur = currentDay(progress);
  const done = completedDays(progress);
  const dayReflections = Object.entries(reflections)
    .filter(([k, v]) => /^\d+$/.test(k) && v.answers.some((a) => a.trim()))
    .sort((a, b) => Number(b[0]) - Number(a[0]));

  return (
    <div className="pt-8">
      <Eyebrow>Your journey</Eyebrow>
      <Title className="mt-1">{done.length === 0 ? "Thirty days, one at a time" : `${done.length} of 30 days explored`}</Title>
      <p className="mt-2 text-[15px] text-muted">Self-paced. Revisit any completed day whenever you like.</p>

      <div role="tablist" className="mt-6 flex gap-6 border-b border-line-strong">
        {(["map", "reflections"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx("-mb-px min-h-11 border-b-[3px] text-[14.5px] font-semibold transition-colors", tab === t ? "border-marigold text-text" : "border-transparent text-muted hover:text-text")}>
            {t === "map" ? "Roadmap" : "Saved reflections"}
          </button>
        ))}
      </div>

      {tab === "map" ? (
        <div className="mt-6 space-y-8">
          {stages.map((st) => (
            <section key={st.week} aria-labelledby={`wk${st.week}`}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 id={`wk${st.week}`} className="font-display text-2xl">
                  <span className="mr-2 text-[13px] font-sans font-bold uppercase tracking-[0.14em]" style={{ color: `var(--${st.tone})` }}>Week {st.week}</span>
                  {st.name}
                </h2>
              </div>
              <ol className="relative space-y-2 pl-6">
                <span aria-hidden className="absolute bottom-3 left-[11px] top-3 w-px bg-line-strong" />
                {outline.filter((d) => d.week === st.week).map((d, i) => {
                  const a = dayAccess(d.day, progress, !!me?.premium, brand.freeDays);
                  const isCur = d.day === cur && a !== "completed";
                  const href = a === "premium" ? "/unlock" : a === "upcoming" ? undefined : `/journey/${d.day}`;
                  const inner = (
                    <>
                      <span
                        aria-hidden
                        className={clsx(
                          "absolute -left-6 top-1/2 grid size-[23px] -translate-y-1/2 place-items-center rounded-full border-2 text-[10px] font-bold",
                          a === "completed" ? "border-transparent bg-sage text-bg" : isCur ? "border-accent bg-bg text-accent" : "border-line-strong bg-bg text-faint",
                        )}
                      >
                        {a === "completed" ? <IconCheck size={13} /> : a === "premium" ? <IconLock size={11} /> : d.day}
                      </span>
                      <span className="flex-1">
                        <span className="block text-[12px] font-semibold text-faint">Day {d.day}{isCur && " · Up next"}</span>
                        <span className={clsx("block text-[15.5px] font-semibold", a === "upcoming" && "text-muted")}>{d.title}</span>
                        <span className="block text-[13px] text-muted">{d.activityLabel}</span>
                      </span>
                      {a === "completed" && <span className="text-[12px] font-semibold text-accent">Repeat</span>}
                    </>
                  );
                  return (
                    <motion.li key={d.day} initial={{ opacity: 0, x: -6 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }} className="relative">
                      {href ? (
                        <Link href={href} className={clsx("flex items-center gap-3 rounded-md border p-4 transition-colors", isCur ? "border-accent/50 bg-accent/10" : "border-line bg-surface hover:border-line-strong")}>{inner}</Link>
                      ) : (
                        <div aria-disabled className="flex items-center gap-3 rounded-md border border-line bg-surface/50 p-4 opacity-75">{inner}</div>
                      )}
                    </motion.li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      ) : dayReflections.length === 0 ? (
        <EmptyState title="No reflections yet" body="At the end of each day you can write a short reflection. They'll be kept here, encrypted and private." />
      ) : (
        <ul className="mt-6 space-y-3">
          {dayReflections.map(([d, r]) => {
            const meta = outline.find((o) => o.day === Number(d));
            return (
              <li key={d} className="card p-5">
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-faint">Day {d} · {new Date(r.savedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                <p className="mt-1 font-display text-lg">{meta?.title}</p>
                {r.answers.filter((x) => x.trim()).map((a, i) => <p key={i} className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-text/90">{a}</p>)}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
