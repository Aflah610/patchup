"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button, Chip, Notice, inputCls } from "@/components/ui";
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
  return (
    <svg viewBox="0 0 240 160" className="mx-auto w-full max-w-[260px]" aria-hidden>
      <rect x="10" y="30" width="220" height="120" rx="10" fill="var(--surface-3)" stroke="var(--line-strong)" />
      <motion.rect x="34" y="40" width="172" height="90" rx="4" fill="var(--text)" opacity=".92" animate={{ y: sealed ? 70 : 10 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
      {[0, 1, 2].map((i) => (
        <motion.rect key={i} x="50" y={56 + i * 14} width={130 - i * 30} height="4" rx="2" fill="var(--bg)" opacity=".35" animate={{ y: (sealed ? 86 : 26) + i * 14 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
      ))}
      <path d="M10 150 L120 85 L230 150" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <motion.path
        d="M10 40 L120 105 L230 40 Z"
        fill="var(--surface-2)"
        stroke="var(--line-strong)"
        style={{ originY: 0, transformBox: "fill-box" }}
        initial={false}
        animate={{ scaleY: sealed ? 1 : -1 }}
        transition={{ duration: 0.6, delay: sealed ? 0.55 : 0 }}
      />
      <AnimatePresence>
        {sealed && (
          <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.1, type: "spring", stiffness: 260, damping: 14 }} style={{ originX: "120px", originY: "105px" }}>
            <circle cx="120" cy="105" r="17" fill="var(--rose)" />
            <circle cx="120" cy="105" r="11" fill="none" stroke="var(--bg)" strokeOpacity=".35" strokeWidth="1.5" />
            <path d="M114 106c0-3 2.6-5.2 6-5.2s6 2.2 6 5.2M116.5 110h7" stroke="var(--bg)" strokeOpacity=".5" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </motion.g>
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
    <Stage className="space-y-5">
      <Envelope sealed={sealed} />
      {!sealed ? (
        <>
          <div className="space-y-1.5">
            <label htmlFor="to" className="block text-[13px] font-semibold text-muted">{mode === "future" ? "To" : "Dear… (a name or nickname, or leave it blank)"}</label>
            <input id="to" value={recipient} maxLength={80} onChange={(e) => setRecipient(e.target.value)} className={inputCls + " font-display text-lg"} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="letter" className="block text-[13px] font-semibold text-muted">Your letter</label>
            <textarea
              id="letter"
              rows={10}
              maxLength={20000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={mode === "future" ? "Dear me, right now I'm…" : "What I wish I could say is…"}
              className={inputCls + " min-h-[220px] resize-y font-display text-[17px] leading-[1.7]"}
              style={{ backgroundImage: "repeating-linear-gradient(transparent, transparent 28.5px, var(--line) 29px)", backgroundAttachment: "local" }}
            />
            <p className="flex justify-between text-[12px] text-faint">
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
          <p className="font-display text-2xl">Sealed.</p>
          <p className="text-[15px] text-muted">
            {mode === "future"
              ? `It will open in ${openOptions.find((o) => o.days === opensIn)?.label.replace("In ", "")}. You'll find it in Support › Unsent Post Office.`
              : "It's stored privately in your Post Office. You can archive or permanently delete it anytime."}
          </p>
          <DoneBar onClick={onComplete} />
        </div>
      )}
    </Stage>
  );
}
