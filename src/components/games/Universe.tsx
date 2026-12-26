"use client";

import clsx from "clsx";
import { m } from "motion/react";
import { useRef, useState } from "react";
import { cloth } from "@/components/layout/cloth";
import { Button, Chip, inputCls } from "@/components/ui";
import { logSession, saveGame, upsertGoal } from "@/lib/client/actions";
import { uid, useAppState } from "@/lib/client/store";
import { DoneBar, Stage, type GameProps } from "./common";

type StarCat = "people" | "interests" | "health" | "work" | "growth" | "values" | "future";
export type Star = { id: string; x: number; y: number; label: string; cat: StarCat };
export type UniverseState = { stars: Star[]; links: [string, string][] };

const cats: Record<StarCat, { label: string; color: string; ideas: string[] }> = {
  people: { label: "Friends & family", color: cloth.tomato, ideas: ["My sister", "College friends", "My grandma", "Work friend"] },
  interests: { label: "Hobbies & creativity", color: cloth.sky, ideas: ["Painting", "Hiking", "Live music", "Cooking", "Gaming", "Writing"] },
  health: { label: "Health", color: "#5fd6a0", ideas: ["Morning walks", "Good sleep", "Yoga", "Therapy"] },
  work: { label: "Career & learning", color: cloth.yellow, ideas: ["My career", "A course", "A side project", "Reading"] },
  growth: { label: "Who I'm becoming", color: cloth.pink, ideas: ["Being braver", "Travel", "Living alone well"] },
  values: { label: "Values", color: cloth.milk, ideas: [] },
  future: { label: "Future goals", color: cloth.yellow, ideas: [] },
};

const VALUES = ["Kindness", "Curiosity", "Courage", "Connection", "Creativity", "Honesty", "Independence", "Adventure", "Calm", "Growth", "Fun", "Loyalty", "Health", "Purpose"];

/** Four-pointed cut-out star. */
const starPath = (r: number) => {
  const k = r * 0.3;
  return `M0 ${-r} L${k} ${-k} L${r} 0 L${k} ${k} L0 ${r} L${-k} ${k} L${-r} 0 L${-k} ${-k}Z`;
};

export function Sky({
  state,
  onSkyClick,
  selected,
  onStarClick,
  height = 300,
}: {
  state: UniverseState;
  onSkyClick?: (x: number, y: number) => void;
  selected?: string | null;
  onStarClick?: (id: string) => void;
  height?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const byId = Object.fromEntries(state.stars.map((s) => [s.id, s]));
  const bg = useRef(Array.from({ length: 40 }, (_, i) => ({ x: (i * 97) % 340, y: (i * 53) % 300, r: (i % 3) * 0.4 + 0.3 }))).current;
  return (
    <svg
      ref={ref}
      viewBox="0 0 340 300"
      style={{ height }}
      className={clsx("w-full rounded-lg bg-[#170d3a]", onSkyClick && "cursor-crosshair")}
      role="img"
      aria-label={`Your constellation: ${state.stars.map((s) => s.label).join(", ") || "empty sky"}`}
      onClick={(e) => {
        if (!onSkyClick || e.target !== e.currentTarget && (e.target as Element).tagName !== "rect") return;
        const r = ref.current!.getBoundingClientRect();
        onSkyClick(((e.clientX - r.left) / r.width) * 340, ((e.clientY - r.top) / r.height) * 300);
      }}
    >
      <rect width="340" height="300" fill="transparent" />
      {bg.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={cloth.lilac} opacity=".6" pointerEvents="none" />)}
      {state.links.map(([a, b], i) =>
        byId[a] && byId[b] ? (
          <m.line key={i} x1={byId[a].x} y1={byId[a].y} x2={byId[b].x} y2={byId[b].y} stroke={cloth.lilac} strokeWidth="2" strokeDasharray="5 4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} pointerEvents="none" />
        ) : null,
      )}
      {state.stars.map((s, i) => {
        const big = s.cat === "values";
        return (
          <g key={s.id} onClick={(e) => { e.stopPropagation(); onStarClick?.(s.id); }} className={onStarClick ? "cursor-pointer" : undefined}>
            <circle cx={s.x} cy={s.y} r={16} fill={cloth.milk} opacity={selected === s.id ? 0.3 : 0} />
            <g transform={`translate(${s.x} ${s.y}) rotate(${(i * 23) % 40})`}>
              <m.path d={starPath(big ? 14 : 11)} fill={cats[s.cat].color} initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12 }} />
            </g>
            <text x={s.x} y={s.y + (big ? 27 : 24)} textAnchor="middle" fontSize={big ? 12.5 : 12} fontWeight={big ? 700 : 600} fill={cloth.milk} pointerEvents="none">{s.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function freeSpot(stars: Star[]): [number, number] {
  for (let tries = 0; tries < 60; tries++) {
    const x = 30 + Math.random() * 280;
    const y = 30 + Math.random() * 230;
    if (stars.every((s) => Math.hypot(s.x - x, s.y - y) > 48)) return [x, y];
  }
  return [30 + Math.random() * 280, 30 + Math.random() * 230];
}

/** Rebuild Your Universe: identity stars, value constellations and future goals. */
export function Universe({ day, onComplete, mode }: GameProps & { mode: "identity" | "values" | "complete" }) {
  const uni = useAppState((s) => (s.games.universe as UniverseState) ?? { stars: [], links: [] });
  const [cat, setCat] = useState<StarCat>(mode === "values" ? "values" : mode === "complete" ? "future" : "people");
  const [label, setLabel] = useState("");
  const [pending, setPending] = useState<[number, number] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const save = (s: UniverseState) => saveGame("universe", s);

  function addStar(text: string, c: StarCat = cat, at?: [number, number]) {
    const t = text.trim();
    if (!t || uni.stars.some((s) => s.label.toLowerCase() === t.toLowerCase() && s.cat === c)) return;
    const [x, y] = at ?? pending ?? freeSpot(uni.stars);
    save({ ...uni, stars: [...uni.stars, { id: uid(), x, y, label: t.slice(0, 28), cat: c }] });
    if (c === "future") upsertGoal({ text: t });
    setLabel("");
    setPending(null);
  }

  function tapStar(id: string) {
    if (mode === "identity") return;
    if (!selected) return setSelected(id);
    if (selected === id) return setSelected(null);
    const exists = uni.links.some(([a, b]) => (a === selected && b === id) || (a === id && b === selected));
    save({ ...uni, links: exists ? uni.links.filter(([a, b]) => !((a === selected && b === id) || (a === id && b === selected))) : [...uni.links, [selected, id]] });
    setSelected(null);
  }

  const identityCount = uni.stars.filter((s) => !["values", "future"].includes(s.cat)).length;
  const valueCount = uni.stars.filter((s) => s.cat === "values").length;
  const futureCount = uni.stars.filter((s) => s.cat === "future").length;
  const ready = mode === "identity" ? identityCount >= 3 : mode === "values" ? valueCount >= 2 && uni.links.length >= 2 : futureCount >= 1;

  return (
    <Stage className="space-y-5">
      <Sky state={uni} selected={selected} onStarClick={tapStar} onSkyClick={mode === "identity" ? (x, y) => setPending([x, y]) : undefined} />
      {mode !== "identity" && (
        <p className="text-[13.5px] text-muted" aria-live="polite">
          {selected ? `Now tap another star to connect it to “${uni.stars.find((s) => s.id === selected)?.label}”.` : "Tap two stars to connect them. Tap a pair again to unlink."}
        </p>
      )}

      {mode === "identity" && (
        <div className="flex flex-wrap gap-2">
          {(Object.keys(cats) as StarCat[]).filter((c) => !["values", "future"].includes(c)).map((c) => (
            <Chip key={c} selected={cat === c} onClick={() => setCat(c)}>
              <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: cats[c].color }} />{cats[c].label}
            </Chip>
          ))}
        </div>
      )}

      {mode === "values" && (
        <div>
          <p className="mb-2 text-[14px] font-semibold">Choose values that matter to you</p>
          <div className="flex flex-wrap gap-2">
            {VALUES.map((v) => {
              const on = uni.stars.some((s) => s.cat === "values" && s.label === v);
              return (
                <Chip key={v} selected={on} onClick={() => (on ? save({ ...uni, stars: uni.stars.filter((s) => !(s.cat === "values" && s.label === v)), links: uni.links }) : addStar(v, "values"))}>{v}</Chip>
              );
            })}
          </div>
        </div>
      )}

      {mode !== "values" && (
        <form onSubmit={(e) => { e.preventDefault(); addStar(label); }} className="space-y-2">
          <label htmlFor="star" className="block text-[14px] font-semibold">
            {mode === "complete" ? "A goal for your next chapter" : pending ? "Name this star" : "Add a star (or tap the sky to place one)"}
          </label>
          <div className="flex gap-2">
            <input id="star" value={label} maxLength={28} onChange={(e) => setLabel(e.target.value)} placeholder={mode === "complete" ? "e.g. Take a pottery class" : "e.g. " + (cats[cat].ideas[0] ?? "")} className={inputCls} />
            <Button type="submit" variant="secondary" disabled={!label.trim()}>Add</Button>
          </div>
          {mode === "identity" && (
            <div className="flex flex-wrap gap-2 pt-1">
              {cats[cat].ideas.map((i) => <button key={i} type="button" onClick={() => addStar(i)} className="min-h-9 rounded-md bg-surface-2 px-3 text-[14px] font-medium text-text">+ {i}</button>)}
            </div>
          )}
        </form>
      )}

      {mode === "complete" && (
        <p className="text-[14px] leading-relaxed text-muted">
          Your constellation holds {identityCount} parts of your life and {valueCount} values. Goals you add here also appear in Me › Goals.
        </p>
      )}

      <DoneBar
        disabled={!ready}
        note={mode === "identity" ? "Add at least three stars." : mode === "values" ? "Choose two values and make two connections." : "Add at least one goal."}
        onClick={() => { logSession("rebuild-your-universe", day); onComplete(); }}
      />
    </Stage>
  );
}
