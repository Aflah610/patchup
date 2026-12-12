"use client";

import clsx from "clsx";
import Link from "next/link";
import { m, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { JourneyDay } from "@/content/types";
import { outline } from "@/content/outline";
import { useSession } from "@/components/layout/Providers";
import { Eyebrow, Title } from "@/components/ui";
import { IconArrow } from "@/components/ui/icons";
import { api } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";
import { createScriptedGuide } from "@/lib/guide/scripted";
import type { GuideContext, GuideLink, GuideOption, GuideTurn } from "@/lib/guide/types";
import { completedDays, currentDay, dayAccess } from "@/lib/journey";

type Entry = { id: number; from: "guide" | "you"; text: string } | { id: number; from: "links"; links: GuideLink[] };

let seq = 0;

export default function GuidePage() {
  const { me } = useSession();
  const s = useAppState((x) => x);
  const reduce = useReducedMotion();
  const engine = useMemo(() => createScriptedGuide(), []);
  const [log, setLog] = useState<Entry[]>([]);
  const [options, setOptions] = useState<GuideOption[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const cur = currentDay(s.progress);
  const meta = outline.find((d) => d.day === cur)!;
  const ctx: GuideContext = {
    name: s.prefs.name ?? null,
    currentDay: cur,
    dayTitle: meta.title,
    activityLabel: meta.activityLabel,
    access: dayAccess(cur, s.progress, !!me?.premium),
    premium: !!me?.premium,
    completedCount: completedDays(s.progress).length,
    loadDay: async (n) => {
      try {
        const r = await api<{ locked: boolean; day?: JourneyDay }>(`/api/journey/${n}`);
        return r.locked ? null : r.day ?? null;
      } catch {
        return null;
      }
    },
  };

  async function show(turn: GuideTurn) {
    setOptions([]);
    for (const m of turn.messages) {
      setTyping(true);
      await new Promise((r) => setTimeout(r, reduce ? 0 : Math.min(900, 250 + m.length * 6)));
      setTyping(false);
      setLog((l) => [...l, { id: ++seq, from: "guide", text: m }]);
    }
    if (turn.links?.length) setLog((l) => [...l, { id: ++seq, from: "links", links: turn.links! }]);
    setOptions(turn.options);
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    engine.start(ctx).then(show);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [log, typing, options, reduce]);

  async function pick(opt: GuideOption) {
    setLog((l) => [...l, { id: ++seq, from: "you", text: opt.label }]);
    await show(await engine.reply(ctx, { optionId: opt.id }));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    setLog((l) => [...l, { id: ++seq, from: "you", text: t }]);
    await show(await engine.reply(ctx, { text: t }));
  }

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col pt-8">
      <header className="border-b border-line-strong pb-4">
        <Eyebrow>Guide</Eyebrow>
        <Title className="mt-1">Talk it through</Title>
        <p className="mt-2 text-[13px] leading-relaxed text-faint">A scripted guide with pre-written replies. Nothing you type here is saved or sent anywhere.</p>
      </header>

      <div className="flex-1 space-y-3 py-5" aria-live="polite">
        {log.map((e) =>
          e.from === "links" ? (
            <div key={e.id} className="ml-0 mr-10 grid gap-2">
              {e.links.map((l, i) => (
                <Link
                  key={l.href + i}
                  href={l.href}
                  className={clsx(
                    "flex min-h-12 items-center justify-between gap-3 rounded-[8px] border px-4 text-[14.5px] font-semibold",
                    i === 0 ? "border-forest bg-marigold text-marigold-ink shadow-[0_3px_0_0_var(--forest)]" : "border-line-strong bg-surface text-text",
                  )}
                >
                  {l.label} <IconArrow size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <m.div
              key={e.id}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={clsx("flex", e.from === "you" ? "justify-end" : "justify-start")}
            >
              <p
                className={clsx(
                  "max-w-[85%] px-4 py-3 text-[15px] leading-relaxed",
                  e.from === "you"
                    ? "rounded-[10px] rounded-br-[2px] bg-moss text-[#fbf8f1]"
                    : "rounded-[10px] rounded-tl-[2px] border border-line bg-surface text-text",
                )}
              >
                {e.text}
              </p>
            </m.div>
          ),
        )}
        {typing && (
          <div className="flex justify-start" aria-label="Guide is typing">
            <span className="inline-flex gap-1 rounded-[10px] rounded-tl-[2px] border border-line bg-surface px-4 py-3.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-1.5 rounded-full bg-faint" style={{ animation: `twinkle 1.2s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {options.length > 0 && (
        <div className="grid gap-2 pb-3" role="group" aria-label="Reply options">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => pick(opt)}
              className="min-h-12 rounded-[8px] border border-line-strong bg-bg px-4 text-left text-[14.5px] font-semibold text-text transition-colors hover:border-forest hover:bg-surface"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={send} className="flex gap-2 border-t border-line pt-3">
        <label htmlFor="guide-input" className="sr-only">Type a message</label>
        <input
          id="guide-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or type a few words…"
          autoComplete="off"
          className="min-h-12 flex-1 rounded-[8px] border border-line-strong bg-surface px-4 text-text placeholder:text-faint focus:border-forest focus:outline-none"
        />
        <button type="submit" disabled={!text.trim()} className="min-h-12 rounded-[8px] border border-forest bg-accent px-4 font-semibold text-accent-ink disabled:opacity-45">
          Send
        </button>
      </form>
    </div>
  );
}
