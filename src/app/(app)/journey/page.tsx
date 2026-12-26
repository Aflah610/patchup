"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { outline, stages } from "@/content/outline";
import { Patch, Quilt } from "@/components/layout/Quilt";
import { useSession } from "@/components/layout/Providers";
import { EmptyState, Title } from "@/components/ui";
import { IconArrow, IconLock } from "@/components/ui/icons";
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
    <div className="pt-6">
      <Title>{done.length === 0 ? "Thirty days, thirty patches" : done.length === 30 ? "Your quilt is finished" : `${done.length} ${done.length === 1 ? "patch" : "patches"} sewn, ${30 - done.length} to go`}</Title>
      <p className="mt-2 text-[16px] leading-snug text-muted">Each finished day sews on a patch. Nothing ever comes undone.</p>

      <Quilt
        className="mt-4"
        done={done}
        current={cur}
        hrefFor={(d) => {
          const a = dayAccess(d, progress, !!me?.premium);
          return a === "premium" ? "/unlock" : a === "upcoming" ? undefined : `/journey/${d}`;
        }}
      />

      <div role="tablist" className="mt-8 grid grid-cols-2 gap-1 rounded-[1.2rem] bg-bg-deep p-1">
        {(["map", "reflections"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx("min-h-11 rounded-md text-[15px] font-bold transition-colors", tab === t ? "bg-surface text-text" : "text-text")}>
            {t === "map" ? "Day by day" : "Saved reflections"}
          </button>
        ))}
      </div>

      {tab === "map" ? (
        <div className="mt-8 space-y-10">
          {stages.map((st) => (
            <section key={st.week} aria-labelledby={`wk${st.week}`}>
              <h2 id={`wk${st.week}`} className="font-display text-[1.9rem] leading-none">{st.name}</h2>
              <p className="mb-4 mt-1.5 text-[14.5px] text-muted">Week {st.week}. {st.blurb}</p>
              <ol className="space-y-2">
                {outline.filter((d) => d.week === st.week).map((d) => {
                  const a = dayAccess(d.day, progress, !!me?.premium);
                  const isCur = d.day === cur && a !== "completed";
                  const href = a === "premium" ? "/unlock" : a === "upcoming" ? undefined : `/journey/${d.day}`;
                  const inner = (
                    <>
                      {a === "completed" || isCur ? (
                        <Patch day={d.day} className="size-14 shrink-0 rounded-[0.7rem]" />
                      ) : (
                        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-[0.7rem] border-2 border-dashed border-line-strong font-display text-[1.2rem]">
                          {a === "premium" ? <IconLock size={16} /> : d.day}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px] font-bold leading-tight">{d.title}</span>
                        <span className="mt-0.5 block text-[14px] opacity-80">Day {d.day}. {d.activityLabel}</span>
                      </span>
                      {a === "completed" && <span className="text-[13.5px] font-bold">Repeat</span>}
                      {isCur && <IconArrow size={20} />}
                    </>
                  );
                  const row = "flex items-center gap-3.5 rounded-[1.2rem] p-2.5 pr-4";
                  return (
                    <li key={d.day}>
                      {href ? (
                        <Link href={href} className={clsx(row, "transition-transform active:scale-[0.98]", isCur ? "bg-marigold text-marigold-ink" : "bg-surface")}>{inner}</Link>
                      ) : (
                        <div aria-disabled className={clsx(row, "text-muted")}>{inner}</div>
                      )}
                    </li>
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
                <p className="text-[12px] font-bold text-faint">Day {d} · {new Date(r.savedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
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
