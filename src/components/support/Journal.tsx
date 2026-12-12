"use client";

import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/layout/Providers";
import { MoodFace, moodScale } from "@/components/session/CheckIn";
import { Button, Chip, EmptyState, ErrorState, Notice, Skeleton, inputCls } from "@/components/ui";
import { IconTrash } from "@/components/ui/icons";
import { api } from "@/lib/client/actions";
import { uid } from "@/lib/client/store";

type Entry = { id: string; kind: string; mood: number | null; prompt: string | null; body: string; createdAt: string };

const basicPrompts = ["What's on my mind right now?", "What do I need today?", "One thing that went okay today was…"];
const guidedPrompts = [
  "What am I most afraid of right now, and how likely is it really?",
  "What did this relationship teach me about what I need?",
  "Who was I before this relationship, and what did I love doing?",
  "What would I tell a friend going through exactly this?",
  "What am I ready to let go of, even just a little?",
  "Where did I show strength this week, even quietly?",
];
const DRAFT = "patchup.drafts.v1:journal";

export function Journal() {
  const { me } = useSession();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [mood, setMood] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await api<{ entries: Entry[] }>("/api/journal");
      setEntries(r.entries);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your journal.");
    }
  }, []);

  useEffect(() => {
    void load();
    const d = localStorage.getItem(DRAFT);
    if (d) {
      try {
        const v = JSON.parse(d) as { body: string; prompt: string | null };
        if (v.body) {
          setBody(v.body);
          setPrompt(v.prompt);
          setWriting(true);
        }
      } catch {}
    }
  }, [load]);

  useEffect(() => {
    if (writing && body) localStorage.setItem(DRAFT, JSON.stringify({ body, prompt }));
  }, [body, prompt, writing]);

  async function save() {
    setSaving(true);
    setSaveError(null);
    try {
      const id = uid();
      await api("/api/journal", { body: { id, kind: "journal", prompt, body, mood } });
      setTimeout(() => localStorage.removeItem(DRAFT), 0);
      localStorage.removeItem(DRAFT);
      setEntries((e) => [{ id, kind: "journal", mood, prompt, body, createdAt: new Date().toISOString() }, ...(e ?? [])]);
      setBody("");
      setPrompt(null);
      setMood(null);
      setWriting(false);
    } catch (e) {
      setSaveError((e instanceof Error ? e.message : "Couldn't save.") + " Your draft is kept on this device.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    try {
      await api(`/api/journal/${id}`, { method: "DELETE" });
      setEntries((e) => (e ?? []).filter((x) => x.id !== id));
      setConfirmDel(null);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Couldn't delete.");
    }
  }

  return (
    <div className="space-y-5">
      <Notice>Entries are encrypted before they&apos;re stored. Nobody at Patchup routinely reads them, and they&apos;re never used for analytics or advertising.</Notice>

      {!writing ? (
        <Button size="lg" block onClick={() => setWriting(true)}>Write an entry</Button>
      ) : (
        <m.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card space-y-4 p-5" aria-label="New entry">
          <div>
            <p className="mb-2 text-[13px] font-semibold text-muted">A prompt, if it helps</p>
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {[...basicPrompts, ...(me?.premium ? guidedPrompts : [])].map((p) => (
                <Chip key={p} selected={prompt === p} onClick={() => setPrompt(prompt === p ? null : p)} className="shrink-0 whitespace-nowrap">{p}</Chip>
              ))}
            </div>
            {!me?.premium && <p className="mt-1.5 text-[12px] text-faint">Guided deeper prompts are included with Patchup Complete.</p>}
          </div>
          {prompt && <p className="font-display text-xl leading-snug">{prompt}</p>}
          <label htmlFor="journal-body" className="sr-only">Journal entry</label>
          <textarea id="journal-body" rows={8} value={body} maxLength={20000} onChange={(e) => setBody(e.target.value)} placeholder="Write freely…" className={inputCls + " min-h-[180px] leading-relaxed"} autoFocus />
          <div>
            <p className="mb-2 text-[13px] font-semibold text-muted">Mood (optional)</p>
            <div className="flex gap-1.5" role="radiogroup" aria-label="Mood">
              {moodScale.map((option) => (
                <button key={option.v} role="radio" aria-checked={mood === option.v} aria-label={option.label} onClick={() => setMood(mood === option.v ? null : option.v)} className={`rounded-full p-1 ${mood === option.v ? "bg-accent/20" : ""}`}>
                  <MoodFace v={option.v} size={34} />
                </button>
              ))}
            </div>
          </div>
          {saveError && <p role="alert" className="text-[14px] text-danger">{saveError}</p>}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setWriting(false)}>Close</Button>
            <Button block disabled={!body.trim() || saving} onClick={save}>{saving ? "Saving…" : "Save entry"}</Button>
          </div>
        </m.section>
      )}

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : entries === null ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : entries.length === 0 ? (
        <EmptyState title="Your journal is empty" body="A few honest lines can help. There's no right way to do this." />
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {entries.map((e) => (
              <m.li key={e.id} layout exit={{ opacity: 0, height: 0 }} className="card overflow-hidden p-0">
                <button className="flex w-full items-start gap-3 p-4 text-left" onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}>
                  {e.mood && <MoodFace v={e.mood} size={30} />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-semibold text-faint">{new Date(e.createdAt).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                    {e.prompt && <span className="block text-[13px] italic text-muted">{e.prompt}</span>}
                    <span className={`block whitespace-pre-wrap text-[15px] leading-relaxed ${open === e.id ? "" : "line-clamp-2"}`}>{e.body}</span>
                  </span>
                </button>
                {open === e.id && (
                  <div className="flex justify-end gap-2 border-t border-line px-4 py-2">
                    {confirmDel === e.id ? (
                      <>
                        <span className="mr-auto self-center text-[13px] text-muted">Delete permanently?</span>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDel(null)}>Cancel</Button>
                        <Button size="sm" variant="danger" onClick={() => remove(e.id)}>Delete</Button>
                      </>
                    ) : (
                      <Button size="sm" variant="quiet" onClick={() => setConfirmDel(e.id)}><IconTrash size={16} /> Delete</Button>
                    )}
                  </div>
                )}
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
