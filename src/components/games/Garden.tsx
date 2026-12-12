"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Button, Chip, inputCls } from "@/components/ui";
import { logSession, saveGame } from "@/lib/client/actions";
import { uid, useAppState } from "@/lib/client/store";
import { DoneBar, Stage, type GameProps } from "./common";

export type Plant = {
  id: string;
  activity: string;
  category: Category;
  plannedFor: string | null; // ISO date for plan mode
  plantedAt: string;
  bloomedAt: string | null;
};
type Category = "connection" | "movement" | "mastery" | "pleasure" | "rest";
export type GardenState = { plants: Plant[] };

const categories: Record<Category, { label: string; color: string; ideas: string[]; stretch: string[] }> = {
  connection: { label: "Connection", color: "var(--rose)", ideas: ["Text a friend hello", "Call a family member", "Have coffee with someone"], stretch: ["Invite someone to a plan", "Join a class or group", "Say yes to an invitation"] },
  movement: { label: "Movement", color: "var(--sage)", ideas: ["Short walk outside", "Stretch for five minutes", "Dance to one song"], stretch: ["Try a new workout", "Walk somewhere new for 30 minutes", "Go to a fitness class"] },
  mastery: { label: "Something done", color: "var(--champagne)", ideas: ["Tidy one small area", "Answer one email", "Do one chore you've avoided"], stretch: ["Finish a task you've put off", "Learn something new for 30 minutes", "Cook a new recipe"] },
  pleasure: { label: "Enjoyment", color: "var(--lavender)", ideas: ["Make a favourite meal", "Listen to an album you love", "Spend time on a hobby"], stretch: ["Visit somewhere you've wanted to go", "Start a creative project", "Plan a small solo adventure"] },
  rest: { label: "Rest", color: "color-mix(in oklab, var(--lavender) 50%, var(--sage))", ideas: ["Take a warm shower", "Go to bed 30 minutes earlier", "Ten minutes with no screens"], stretch: ["A full evening off your phone", "A slow morning routine", "A day trip somewhere calm"] },
};

function Flower({ plant, x, i }: { plant: Plant; x: number; i: number }) {
  const bloomed = !!plant.bloomedAt;
  const color = categories[plant.category].color;
  const h = 46 + (i % 3) * 10;
  return (
    <g transform={`translate(${x} 0)`}>
      <motion.path
        d={`M0 160 C-3 ${160 - h / 2} 3 ${160 - h * 0.8} 0 ${160 - h}`}
        stroke="var(--sage)"
        strokeWidth="2.5"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: bloomed ? 1 : 0.45 }}
        transition={{ duration: 1.1, ease: "easeOut" }}
      />
      <motion.ellipse cx="-7" cy={160 - h * 0.35} rx="7" ry="3.2" fill="var(--sage)" transform={`rotate(-30 -7 ${160 - h * 0.35})`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 }} />
      {bloomed ? (
        <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 140, damping: 11, delay: 0.6 }} style={{ originX: "0px", originY: `${160 - h}px` }}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx="0" cy={160 - h - 8} rx="5" ry="9" fill={color} opacity=".95" transform={`rotate(${a} 0 ${160 - h})`} />
          ))}
          <circle cx="0" cy={160 - h} r="4.5" fill="var(--champagne)" />
        </motion.g>
      ) : (
        <motion.circle cx="0" cy={160 - h * 0.45} r="4" fill={color} opacity=".7" initial={{ scale: 0 }} animate={{ scale: 1 }} />
      )}
    </g>
  );
}

export function GardenScene({ plants }: { plants: Plant[] }) {
  const shown = plants.slice(-12);
  return (
    <svg viewBox="0 0 340 180" className="w-full" role="img" aria-label={`Your garden: ${plants.filter((p) => p.bloomedAt).length} flowers in bloom, ${plants.filter((p) => !p.bloomedAt).length} growing`}>
      <defs>
        <linearGradient id="soil" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--sage)" stopOpacity=".35" />
          <stop offset="1" stopColor="var(--sage)" stopOpacity=".05" />
        </linearGradient>
      </defs>
      <path d="M0 160 C80 148 250 150 340 158 V180 H0Z" fill="url(#soil)" />
      {shown.length === 0 && <text x="170" y="120" textAnchor="middle" fill="var(--faint)" fontSize="12">Your garden is ready for its first flower</text>}
      {shown.map((p, i) => (
        <Flower key={p.id} plant={p} i={i} x={shown.length === 1 ? 170 : 24 + (i * 292) / (shown.length - 1)} />
      ))}
    </svg>
  );
}

/**
 * The Little Garden (behavioural activation). Flowers bloom when the user
 * marks a real activity done. Nothing ever wilts or disappears.
 */
export function Garden({ day, onComplete, mode }: GameProps & { mode: "plant" | "grow" | "plan" }) {
  const garden = useAppState((s) => (s.games.garden as GardenState) ?? { plants: [] });
  const [cat, setCat] = useState<Category>("movement");
  const [custom, setCustom] = useState("");
  const [planDay, setPlanDay] = useState(0);
  const thisSession = garden.plants.filter((p) => p.plantedAt.slice(0, 10) === new Date().toISOString().slice(0, 10));
  const ideas = mode === "grow" ? categories[cat].stretch : categories[cat].ideas;

  function plant(activity: string) {
    if (!activity.trim()) return;
    const date = mode === "plan" ? new Date(Date.now() + planDay * 86_400_000).toISOString().slice(0, 10) : null;
    const p: Plant = { id: uid(), activity: activity.trim(), category: cat, plannedFor: date, plantedAt: new Date().toISOString(), bloomedAt: null };
    saveGame("garden", { plants: [...garden.plants, p] });
    setCustom("");
    if (mode === "plan") setPlanDay((d) => Math.min(6, d + 1));
  }

  function bloom(id: string) {
    saveGame("garden", { plants: garden.plants.map((p) => (p.id === id ? { ...p, bloomedAt: p.bloomedAt ?? new Date().toISOString() } : p)) });
  }

  const ready = mode === "plan" ? thisSession.length >= 3 : thisSession.length >= 1;
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * 86_400_000));

  return (
    <Stage className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-b from-surface-2 to-surface p-2">
        <GardenScene plants={garden.plants} />
      </div>

      {mode === "plan" && (
        <div>
          <p className="mb-2 text-[14px] font-semibold">Which day?</p>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
            {days.map((d, i) => (
              <Chip key={i} selected={planDay === i} onClick={() => setPlanDay(i)}>
                {i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" })}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-[14px] font-semibold">Choose a garden bed</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(categories) as Category[]).map((c) => (
            <Chip key={c} selected={cat === c} onClick={() => setCat(c)}>
              <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: categories[c].color }} />
              {categories[c].label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[14px] font-semibold">{mode === "grow" ? "Something slightly stretching" : "Something small and realistic"}</p>
        {ideas.map((idea) => (
          <button key={idea} onClick={() => plant(idea)} className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-line bg-surface-2 px-4 text-left text-[15px] hover:border-accent/50">
            {idea} <span className="text-[13px] font-semibold text-accent">Plant</span>
          </button>
        ))}
        <form onSubmit={(e) => { e.preventDefault(); plant(custom); }} className="flex gap-2">
          <label htmlFor="garden-custom" className="sr-only">Your own activity</label>
          <input id="garden-custom" value={custom} maxLength={80} onChange={(e) => setCustom(e.target.value)} placeholder="Or write your own…" className={inputCls} />
          <Button type="submit" variant="secondary" disabled={!custom.trim()}>Plant</Button>
        </form>
      </div>

      <AnimatePresence>
        {thisSession.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <p className="text-[14px] font-semibold">Planted today</p>
            {thisSession.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3">
                <div>
                  <p className="text-[15px]">{p.activity}</p>
                  <p className="text-[12px] text-faint">
                    {categories[p.category].label}
                    {p.plannedFor && ` · ${new Date(p.plannedFor + "T12:00").toLocaleDateString("en-US", { weekday: "long" })}`}
                  </p>
                </div>
                <Button size="sm" variant={p.bloomedAt ? "ghost" : "secondary"} disabled={!!p.bloomedAt} onClick={() => bloom(p.id)} className={clsx(p.bloomedAt && "text-sage")}>
                  {p.bloomedAt ? "Bloomed" : "I did it"}
                </Button>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <DoneBar
        disabled={!ready}
        note={mode === "plan" ? "Plant at least three activities across the week." : "You can mark it done later in Support › Little Garden."}
        onClick={() => {
          logSession("little-garden", day);
          onComplete();
        }}
      />
    </Stage>
  );
}
