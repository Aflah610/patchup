"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import { Pip } from "@/components/layout/Art";
import { cloth } from "@/components/layout/cloth";
import { Button, Chip, Notice } from "@/components/ui";
import { api, logSession } from "@/lib/client/actions";
import { uid } from "@/lib/client/store";
import { DoneBar, Stage, type GameProps } from "./common";

const DRAFT_KEY = "patchup.drafts.v1";
const openOptions = [
  { label: "In 1 month", days: 30 },
  { label: "In 3 months", days: 91 },
  { label: "In 6 months", days: 182 },
];

/** Envelope with a sealing animation. */
function Envelope({ sealed }: { sealed: boolean }) {
  const ease = [0.22, 1, 0.36, 1] as const;
  return (
    <svg viewBox="0 0 320 236" className="w-full" aria-hidden>
      <defs>
        <pattern id="airmail" width="56" height="20" patternUnits="userSpaceOnUse" patternTransform="skewX(-28)">
          <rect width="56" height="20" fill="#fff" />
          <rect width="17" height="20" fill={cloth.tomato} />
          <rect x="28" width="17" height="20" fill={cloth.cobalt} />
        </pattern>
        <clipPath id="env"><rect x="12" y="76" width="296" height="152" rx="12" /></clipPath>
      </defs>
      <rect x="12" y="76" width="296" height="152" rx="12" fill="#ffd9e6" />
      {!sealed && <path d="M12 86 L160 4 L308 86 Z" fill={cloth.pink} />}
      <m.g initial={false} animate={{ y: sealed ? 52 : 0 }} transition={{ duration: 0.7, ease }}>
        <rect x="40" y="26" width="240" height="150" rx="5" fill="#fff" />
        {!sealed && [0, 1, 2, 3].map((i) => <path key={i} d={`M60 ${50 + i * 17} q12 -7 24 0 t24 0 t24 0 ${i < 3 ? "t24 0 t24 0" : ""} ${i < 2 ? "t24 0" : ""}`} stroke={cloth.cobalt} strokeWidth="3" fill="none" strokeLinecap="round" />)}
      </m.g>
      <g clipPath="url(#env)">
        <path d="M12 228 V92 L160 172 L308 92 V228Z" fill="#fff6ec" />
        <path d="M12 228 L132 150 q28 -16 56 0 L308 228Z" fill="#ffe9d6" />
        <rect x="0" y="214" width="330" height="16" fill="url(#airmail)" />
      </g>
      <AnimatePresence>
        {sealed && (
          <m.path key="flap" d="M12 84 Q14 76 24 76 H296 Q306 76 308 84 L176 164 Q160 173 144 164Z" fill={cloth.pink} initial={{ scaleY: -1 }} animate={{ scaleY: 1 }} transition={{ duration: 0.55, delay: 0.55, ease }} style={{ originY: 0 }} />
        )}
        {sealed && (
          <m.g key="seal" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 1.1, type: "spring", stiffness: 260, damping: 13 }}>
            <svg x="117" y="112" width="86" height="86" viewBox="0 0 200 200"><Pip mood="asleep" /></svg>
          </m.g>
        )}
      </AnimatePresence>
    </svg>
  );
}

/**
 * The Unsent Post Office (bounded expressive writing). Letters are never sent
 * anywhere. They're stored encrypted on our server, or kept as a local draft
 * if the network fails.
 */
export function PostOffice({ day, onComplete, mode }: GameProps & { mode: "unsent" | "future" }) {
  const [recipient, setRecipient] = useState(mode === "future" ? "Future me" : "");
  const [body, setBody] = useState("");
  const [opensIn, setOpensIn] = useState(91);
  const [sealed, setSealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [startedAt] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const draftKey = `${DRAFT_KEY}:${mode}`;

  useEffect(() => {
    const d = localStorage.getItem(draftKey);
    if (d) {
      try {
        const v = JSON.parse(d) as { recipient: string; body: string };
        setRecipient(v.recipient);
        setBody(v.body);
      } catch {}
    }
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, [draftKey]);

  useEffect(() => {
    if (!sealed && (body || recipient)) localStorage.setItem(draftKey, JSON.stringify({ recipient, body }));
  }, [body, recipient, sealed, draftKey]);

  const minutes = Math.floor((now - startedAt) / 60_000);

  async function seal() {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ ok?: boolean; locked?: boolean }>("/api/letters", {
        body: {
          id: uid(),
          kind: mode,
          recipient: recipient.trim(),
          body,
          opensAt: mode === "future" ? new Date(Date.now() + opensIn * 86_400_000).toISOString() : null,
        },
      });
      if (res.locked) {
        setLocked(true);
        return;
      }
      localStorage.removeItem(draftKey);
      setSealed(true);
      logSession("unsent-post-office", day);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't seal your letter. Your draft is saved on this device.");
    } finally {
      setBusy(false);
    }
  }

  if (locked) return <Stage><Notice>Letters are part of Patchup Complete. Your draft is kept on this device.</Notice></Stage>;

  return (
    <div className="space-y-5">
      <Envelope sealed={sealed} />
      {!sealed ? (
        <>
          <div className="overflow-hidden rounded-[1.2rem] bg-white text-[#21123a]">
            <div className="airmail h-3" aria-hidden />
            <div className="px-5 pb-3 pt-4">
              <label htmlFor="to" className="block text-[14px] font-bold">{mode === "future" ? "To" : "Dear… (or leave it blank)"}</label>
              <input id="to" value={recipient} maxLength={80} onChange={(e) => setRecipient(e.target.value)} className="w-full border-b-2 border-dashed border-[#21123a]/30 bg-transparent py-1 font-hand text-[1.9rem] leading-none text-[#2a47e8] focus:border-[#2a47e8] focus:outline-none" />
              <label htmlFor="letter" className="mt-4 block text-[14px] font-bold">Your letter</label>
              <textarea
                id="letter"
                rows={8}
                maxLength={20000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={mode === "future" ? "Dear me, right now I'm…" : "What I wish I could say is…"}
                className="mt-1 min-h-[272px] w-full resize-none bg-transparent font-hand text-[1.75rem] leading-[34px] text-[#2a47e8] placeholder:text-[#21123a]/60 caret-[#f4442e] focus:outline-none"
                style={{ backgroundImage: "repeating-linear-gradient(transparent, transparent 32px, rgb(42 71 232 / .22) 32px, rgb(42 71 232 / .22) 34px)", backgroundAttachment: "local" }}
              />
            </div>
          </div>
          <div>
            <p className="flex justify-between text-[13.5px] font-medium">
              <span>{minutes >= 12 ? "You've been writing a while. It might be a good time to bring it to a close." : "Patchup never sends this to anyone."}</span>
              <span>{body.length.toLocaleString()} chars</span>
            </p>
          </div>
          {mode === "future" && (
            <div>
              <p className="mb-2 text-[14px] font-semibold">When should it open?</p>
              <div className="flex flex-wrap gap-2">
                {openOptions.map((o) => <Chip key={o.days} selected={opensIn === o.days} onClick={() => setOpensIn(o.days)}>{o.label}</Chip>)}
              </div>
            </div>
          )}
          {error && <p role="alert" className="text-[14px] text-danger">{error}</p>}
          <Button size="lg" block disabled={!body.trim() || busy} onClick={seal}>{busy ? "Sealing…" : "Seal the letter"}</Button>
        </>
      ) : (
        <div className="space-y-3 text-center" role="status">
          <p className="font-display text-[2.6rem] leading-none">Sealed.</p>
          <p className="text-[16px]">
            {mode === "future"
              ? `It will open in ${openOptions.find((o) => o.days === opensIn)?.label.replace("In ", "")}. You'll find it in Support › Unsent Post Office.`
              : "It's stored privately in your Post Office. You can archive or permanently delete it anytime."}
          </p>
          <DoneBar onClick={onComplete} />
        </div>
      )}
    </div>
  );
}
