"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import type { CardSortDeck } from "@/content/types";
import { Button } from "@/components/ui";
import { getGame, logSession, saveGame } from "@/lib/client/actions";
import { DoneBar, Stage, type GameProps } from "./common";

type Placement = { cardId: string; bin: string };

/**
 * Generic sorting engine behind Fact or Fear?, What Can I Control?, the
 * responsibility sort and the healthy-love values sort. Tap-to-place and
 * drag-to-place are both supported; every control is a real button for
 * keyboard and screen-reader users.
 */
export function CardSort({ deck, day, onComplete }: GameProps & { deck: CardSortDeck }) {
  const [placed, setPlaced] = useState<Placement[]>([]);
  const [feedback, setFeedback] = useState<{ cardId: string; bin: string } | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const binRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const remaining = deck.cards.filter((c) => !placed.some((p) => p.cardId === c.id));
  const current = remaining[0];
  const fb = feedback ? deck.cards.find((c) => c.id === feedback.cardId) : null;
  const finished = !current && !feedback;

  function place(bin: string) {
    if (!current || feedback) return;
    setPlaced((p) => [...p, { cardId: current.id, bin }]);
    if (deck.openEnded) return;
    setFeedback({ cardId: current.id, bin });
  }

  function binAt(x: number, y: number) {
    for (const [id, el] of Object.entries(binRefs.current)) {
      const r = el?.getBoundingClientRect();
      if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return id;
    }
    return null;
  }

  function finish() {
    const all = getGame<Record<string, Placement[]>>("cardSorts", {});
    saveGame("cardSorts", { ...all, [deck.id]: placed });
    logSession(deck.id, day);
    onComplete();
  }

  return (
    <Stage className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="font-display text-xl">{deck.title}</p>
        <p className="text-[13px] font-semibold text-faint" aria-live="polite">
          {Math.min(placed.length + (feedback ? 0 : 1), deck.cards.length)} / {deck.cards.length}
        </p>
      </div>
      <p className="text-[14px] text-muted">{deck.instructions}</p>

      <div className="relative grid min-h-[150px] place-items-center">
        <AnimatePresence mode="popLayout">
          {current && !feedback && (
            <motion.div
              key={current.id}
              drag
              dragSnapToOrigin
              dragElastic={0.6}
              onDrag={(_, info) => setDragOver(binAt(info.point.x - window.scrollX, info.point.y - window.scrollY))}
              onDragEnd={(_, info) => {
                const bin = binAt(info.point.x - window.scrollX, info.point.y - window.scrollY);
                setDragOver(null);
                if (bin) place(bin);
              }}
              initial={{ opacity: 0, y: 20, rotate: -2, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              whileDrag={{ scale: 1.04, rotate: 2, cursor: "grabbing" }}
              className="w-full max-w-[320px] cursor-grab touch-none select-none rounded-3xl border border-line-strong bg-surface-2 p-6 text-center shadow-xl"
            >
              <p className="font-display text-[1.45rem] leading-snug">&ldquo;{current.text}&rdquo;</p>
              <p className="mt-3 text-[12px] text-faint">Drag to a box, or tap one below</p>
            </motion.div>
          )}
          {feedback && fb && (
            <motion.div
              key={"fb" + fb.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full space-y-3 rounded-3xl border border-line bg-surface-2 p-5"
              role="status"
            >
              <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-faint">&ldquo;{fb.text}&rdquo;</p>
              <p className={clsx("font-semibold", fb.accepted.includes(feedback.bin) ? "text-sage" : "text-champagne")}>
                {fb.accepted.includes(feedback.bin)
                  ? "That fits."
                  : `Another way to see it: ${fb.accepted.map((a) => deck.bins.find((b) => b.id === a)?.label.toLowerCase()).join(" or ")}.`}
              </p>
              <p className="text-[15px] leading-relaxed text-text/90">{fb.explanation}</p>
              <Button block onClick={() => setFeedback(null)}>{remaining.length ? "Next thought" : "See summary"}</Button>
            </motion.div>
          )}
          {finished && (
            <motion.div key="summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full space-y-3">
              {deck.bins.map((b) => {
                const cards = placed.filter((p) => p.bin === b.id).map((p) => deck.cards.find((c) => c.id === p.cardId)!);
                return (
                  <div key={b.id} className="rounded-2xl border border-line bg-surface-2 p-4">
                    <p className="text-[13px] font-bold">{b.label} <span className="text-faint">({cards.length})</span></p>
                    {cards.length > 0 && (
                      <ul className="mt-1.5 space-y-1 text-[14px] text-muted">
                        {cards.map((c) => <li key={c.id}>· {c.text}</li>)}
                      </ul>
                    )}
                  </div>
                );
              })}
              <p className="pt-1 text-[15px] leading-relaxed">{deck.closing}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!finished && (
        <div className={clsx("grid gap-2.5", deck.bins.length === 2 ? "grid-cols-2" : deck.bins.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
          {deck.bins.map((b) => {
            const count = placed.filter((p) => p.bin === b.id).length;
            return (
              <button
                key={b.id}
                ref={(el) => {
                  binRefs.current[b.id] = el;
                }}
                type="button"
                disabled={!current || !!feedback}
                onClick={() => place(b.id)}
                aria-label={`Place in ${b.label}`}
                className={clsx(
                  "flex min-h-[88px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-3 text-center transition-all",
                  dragOver === b.id ? "scale-[1.03] border-accent bg-accent/15" : "border-line-strong bg-surface hover:border-accent/60",
                  "disabled:opacity-60",
                )}
              >
                <span className="text-[14px] font-bold leading-tight">{b.label}</span>
                {b.hint && <span className="mt-1 text-[11.5px] leading-tight text-faint">{b.hint}</span>}
                {count > 0 && <span className="mt-1.5 rounded-full bg-accent/15 px-2 text-[11px] font-bold text-accent">{count}</span>}
              </button>
            );
          })}
        </div>
      )}
      {finished && <DoneBar onClick={finish} />}
    </Stage>
  );
}
