"use client";

import clsx from "clsx";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { cloth } from "@/components/layout/cloth";
import { Button, Chip } from "@/components/ui";
import { logSession, saveGame } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";
import { DoneBar, Stage, type GameProps } from "./common";

type SlotId = "plant" | "reading" | "desk" | "bed" | "music" | "lamp";
export type RoomState = { items: Partial<Record<SlotId, { routine: string; addedAt: string; checkIns: number }>> };

const slots: Record<SlotId, { label: string; routines: string[] }> = {
  plant: { label: "A plant", routines: ["Water and open the curtains each morning", "Step outside for five minutes daily", "Eat one meal by a window"] },
  reading: { label: "Reading corner", routines: ["Read ten pages before bed", "A podcast on the weekend", "Journal for five minutes"] },
  desk: { label: "Creative desk", routines: ["Twenty minutes on a project", "Learn something new each week", "Sketch, write or make something small"] },
  bed: { label: "Cosy bed", routines: ["Phone out of reach by 11pm", "Same wake-up time most days", "Wind-down routine for 15 minutes"] },
  music: { label: "Music corner", routines: ["A morning playlist", "Dance to one song daily", "Practise an instrument"] },
  lamp: { label: "Warm lamp", routines: ["Screens dimmed after 9pm", "A calming evening drink", "Light a candle and breathe"] },
};

/** Illustrated room. Each object appears once it has been given a routine. */
export function RoomScene({ state, onSlot, active }: { state: RoomState; onSlot?: (s: SlotId) => void; active?: SlotId | null }) {
  const has = (s: SlotId) => !!state.items[s];
  const slotBtn = (s: SlotId, x: number, y: number) =>
    onSlot && !has(s) ? (
      <g key={s} onClick={() => onSlot(s)} className="cursor-pointer" role="button" aria-label={`Add ${slots[s].label}`} tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSlot(s)}>
        <circle cx={x} cy={y} r="13" fill={active === s ? cloth.yellow : cloth.milk} stroke={cloth.ink} strokeWidth="1.5" strokeDasharray="3 3" />
        <text x={x} y={y + 4.5} textAnchor="middle" fontSize="15" fontWeight="700" fill={cloth.ink}>+</text>
      </g>
    ) : null;
  const appear = { initial: { opacity: 0, y: 10, scale: 0.9 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: "spring" as const, stiffness: 200, damping: 16 } };
  return (
    <svg viewBox="0 0 340 230" className="w-full rounded-lg" role="img" aria-label={`Your room with ${Object.keys(state.items).length} of 6 objects`}>
      <rect width="340" height="230" fill={cloth.pink} />
      <rect y="170" width="340" height="60" fill={cloth.cobalt} />
      <rect x="120" y="30" width="100" height="70" rx="6" fill={cloth.sky} stroke={cloth.milk} strokeWidth="5" />
      <line x1="170" y1="30" x2="170" y2="100" stroke={cloth.milk} strokeWidth="4" />
      <circle cx="198" cy="52" r="8" fill={cloth.yellow} />
      {/* bed */}
      {has("bed") && <m.g {...appear}><rect x="210" y="138" width="116" height="40" rx="8" fill={cloth.lilac} /><rect x="214" y="128" width="34" height="18" rx="6" fill={cloth.ink} /><rect x="210" y="170" width="116" height="14" rx="3" fill={cloth.milk} /></m.g>}
      {/* desk */}
      {has("desk") && <m.g {...appear}><rect x="20" y="132" width="92" height="8" rx="2" fill={cloth.yellow} /><rect x="26" y="140" width="6" height="40" fill={cloth.ink} /><rect x="100" y="140" width="6" height="40" fill={cloth.ink} /><rect x="40" y="112" width="34" height="20" rx="2" fill={cloth.tomato} /><rect x="80" y="116" width="10" height="16" fill={cloth.lilac} /></m.g>}
      {/* plant */}
      {has("plant") && <m.g {...appear}><path d="M128 100 h18 l-3 16 h-12z" fill={cloth.tomato} /><ellipse cx="131" cy="92" rx="5" ry="10" fill={cloth.green} transform="rotate(-25 131 92)" /><ellipse cx="143" cy="90" rx="5" ry="11" fill={cloth.green} transform="rotate(20 143 90)" /><ellipse cx="137" cy="86" rx="4" ry="12" fill={cloth.green} /></m.g>}
      {/* reading corner */}
      {has("reading") && <m.g {...appear}><rect x="244" y="40" width="70" height="6" rx="2" fill={cloth.yellow} />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={250 + i * 11} y={18 + (i % 2) * 4} width="8" height={22 - (i % 2) * 4} fill={[cloth.tomato, cloth.cobalt, cloth.green, cloth.yellow, cloth.ink][i]} />)}</m.g>}
      {/* music */}
      {has("music") && <m.g {...appear}><ellipse cx="60" cy="196" rx="20" ry="7" fill={cloth.milk} /><rect x="44" y="170" width="32" height="26" rx="4" fill={cloth.lilac} /><circle cx="60" cy="183" r="7" fill={cloth.ink} /><path d="M86 160 v-16 l10 -3 v16" stroke={cloth.ink} strokeWidth="1.5" fill="none" /></m.g>}
      {/* lamp */}
      {has("lamp") && <m.g {...appear}><circle cx="180" cy="150" r="40" fill={cloth.yellow} opacity=".35" /><path d="M170 130 h20 l6 18 h-32z" fill={cloth.yellow} /><rect x="178" y="148" width="4" height="28" fill={cloth.ink} /><rect x="170" y="176" width="20" height="4" rx="2" fill={cloth.ink} /></m.g>}
      {slotBtn("bed", 268, 152)}
      {slotBtn("desk", 66, 140)}
      {slotBtn("plant", 137, 108)}
      {slotBtn("reading", 280, 34)}
      {slotBtn("music", 60, 186)}
      {slotBtn("lamp", 180, 156)}
    </svg>
  );
}

/** A Room of My Own: routine building through a room you decorate. */
export function Room({ day, onComplete }: GameProps) {
  const room = useAppState((s) => (s.games.room as RoomState) ?? { items: {} });
  const [active, setActive] = useState<SlotId | null>(null);
  const count = Object.keys(room.items).length;

  function choose(routine: string) {
    if (!active) return;
    saveGame("room", { items: { ...room.items, [active]: { routine, addedAt: new Date().toISOString(), checkIns: 0 } } });
    setActive(null);
  }

  return (
    <Stage className="space-y-5">
      <RoomScene state={room} onSlot={setActive} active={active} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Room objects">
        {(Object.keys(slots) as SlotId[]).map((s) => (
          <Chip key={s} selected={active === s || !!room.items[s]} disabled={!!room.items[s]} onClick={() => setActive(s)} className={clsx(room.items[s] && "opacity-70")}>
            {room.items[s] ? "✓ " : ""}{slots[s].label}
          </Chip>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {active && (
          <m.div key={active} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-2 rounded-md bg-surface-2 p-4">
            <p className="text-[14px] font-semibold">{slots[active].label}: which routine will it stand for?</p>
            {slots[active].routines.map((r) => (
              <Button key={r} variant="secondary" block className="justify-start text-left" onClick={() => choose(r)}>{r}</Button>
            ))}
          </m.div>
        )}
      </AnimatePresence>
      {count > 0 && (
        <ul className="space-y-1.5 text-[14px] text-muted">
          {(Object.entries(room.items) as [SlotId, { routine: string }][]).map(([s, v]) => (
            <li key={s}><span className="font-semibold text-text">{slots[s].label}:</span> {v.routine}</li>
          ))}
        </ul>
      )}
      <DoneBar disabled={count < 2} note="Add at least two objects. Start small." onClick={() => { logSession("room-of-my-own", day); onComplete(); }} />
    </Stage>
  );
}
