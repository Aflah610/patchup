"use client";

import clsx from "clsx";
import { motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PostOffice } from "@/components/games/PostOffice";
import { NextStep } from "@/components/games/NextStep";
import { Button, ButtonLink, Chip, EmptyState, ErrorState, Notice, Skeleton, inputCls } from "@/components/ui";
import { IconEnvelope, IconLock, IconTrash } from "@/components/ui/icons";
import type { ScenarioSet } from "@/content/types";
import { addBoundaryEvent, addMood, api, removeBoundaryEvent, setBoundarySettings } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";
import { boundarySummary } from "@/lib/journey";

/* ============================ Unsent Post Office ============================ */

type Letter = { id: string; kind: "unsent" | "future"; recipient: string; body: string | null; sealed: boolean; opensAt: string | null; archived: boolean; createdAt: string };

export function Letters() {
  const [letters, setLetters] = useState<Letter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [writing, setWriting] = useState<"unsent" | "future" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      setLetters((await api<{ letters: Letter[] }>("/api/letters")).letters ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load letters.");
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function archive(l: Letter) {
    await api(`/api/letters/${l.id}`, { method: "PATCH", body: { archived: !l.archived } });
    setLetters((x) => x!.map((y) => (y.id === l.id ? { ...y, archived: !y.archived } : y)));
  }
  async function remove(id: string) {
    await api(`/api/letters/${id}`, { method: "DELETE" });
    setLetters((x) => x!.filter((y) => y.id !== id));
    setConfirm(null);
  }

  if (writing) {
    return (
      <div className="space-y-3">
        <PostOffice day={null} mode={writing} onComplete={() => { setWriting(null); void load(); }} />
        <Button variant="quiet" block onClick={() => setWriting(null)}>Back to the Post Office</Button>
      </div>
    );
  }
  const shown = (letters ?? []).filter((l) => l.archived === showArchived);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={() => setWriting("unsent")}>Unsent letter</Button>
        <Button variant="secondary" onClick={() => setWriting("future")}>To future me</Button>
      </div>
      <Notice>Writing helps most when it has an ending. If you find yourself rereading letters often, archiving them may help you move forward.</Notice>
      <div className="flex gap-2">
        <Chip selected={!showArchived} onClick={() => setShowArchived(false)}>Letters</Chip>
        <Chip selected={showArchived} onClick={() => setShowArchived(true)}>Archived</Chip>
      </div>
      {error ? <ErrorState message={error} onRetry={load} /> : letters === null ? <Skeleton className="h-28" /> : shown.length === 0 ? (
        <EmptyState title={showArchived ? "Nothing archived" : "No letters yet"} body="Your sealed letters will rest here. Patchup never sends them." art={<IconEnvelope size={48} />} />
      ) : (
        <ul className="space-y-3">
          {shown.map((l) => (
            <li key={l.id} className="card p-4">
              <button className="flex w-full items-center gap-3 text-left" onClick={() => !l.sealed && setOpen(open === l.id ? null : l.id)} aria-expanded={open === l.id}>
                <span className={clsx("grid size-11 shrink-0 place-items-center rounded-xl", l.kind === "future" ? "bg-champagne/15 text-champagne" : "bg-rose/15 text-rose")}>
                  {l.sealed ? <IconLock size={18} /> : <IconEnvelope size={20} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg">{l.recipient}</span>
                  <span className="block text-[12.5px] text-faint">
                    Sealed {new Date(l.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    {l.sealed && l.opensAt && ` · Opens ${new Date(l.opensAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })}`}
                  </span>
                </span>
              </button>
              {open === l.id && l.body && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 space-y-3">
                  <p className="whitespace-pre-wrap font-display text-[16.5px] leading-[1.7]">{l.body}</p>
                  <div className="flex justify-end gap-2 border-t border-line pt-3">
                    {confirm === l.id ? (
                      <>
                        <span className="mr-auto self-center text-[13px] text-muted">Delete forever?</span>
                        <Button size="sm" variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
                        <Button size="sm" variant="danger" onClick={() => remove(l.id)}>Delete</Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => archive(l)}>{l.archived ? "Unarchive" : "Archive"}</Button>
                        <Button size="sm" variant="quiet" onClick={() => setConfirm(l.id)}><IconTrash size={16} /> Delete</Button>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ============================== Night Comfort ============================== */

const nightTracks = [
  { id: "breath", title: "Slow breathing", minutes: 3, steps: ["Settle into a comfortable position.", "Breathe in gently for four.", "Breathe out slowly for six.", "Let your jaw and shoulders soften.", "Keep going at your own pace."] },
  { id: "body", title: "Body scan", minutes: 5, steps: ["Notice your feet. Let them be heavy.", "Notice your legs, your hips. Let them sink.", "Notice your belly rise and fall.", "Soften your hands, arms, shoulders.", "Let your face relax, even your forehead."] },
  { id: "kind", title: "Kind words for tonight", minutes: 2, steps: ["Tonight is hard, and you're getting through it.", "You don't have to solve anything before morning.", "Thoughts can wait. They'll still be there, smaller, in daylight.", "You're allowed to rest."] },
];

/** Calming low-frequency tone generated on-device (no audio files, no network). */
function useHum() {
  const [ctx, setCtx] = useState<AudioContext | null>(null);
  const start = () => {
    const c = new AudioContext();
    const gain = c.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.05, c.currentTime + 3);
    [110, 164.8, 220].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f + i * 0.3;
      o.connect(gain);
      o.start();
    });
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 600;
    gain.connect(lp).connect(c.destination);
    setCtx(c);
  };
  const stop = () => {
    ctx?.close();
    setCtx(null);
  };
  useEffect(() => () => void ctx?.close(), [ctx]);
  return { on: !!ctx, start, stop };
}

export function NightComfort() {
  const [track, setTrack] = useState<(typeof nightTracks)[number] | null>(null);
  const [step, setStep] = useState(0);
  const [note, setNote] = useState("");
  const [parked, setParked] = useState(false);
  const hum = useHum();
  useEffect(() => {
    document.documentElement.dataset.night = "true";
    return () => {
      delete document.documentElement.dataset.night;
    };
  }, []);
  useEffect(() => {
    if (!track) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, track.steps.length - 1)), (track.minutes * 60_000) / track.steps.length);
    return () => clearInterval(t);
  }, [track]);

  async function park() {
    if (!note.trim()) return;
    try {
      await api("/api/journal", { body: { kind: "thought_park", body: note.trim(), prompt: "Parked for tomorrow" } });
      setParked(true);
      setNote("");
    } catch {
      setParked(false);
    }
  }

  return (
    <div className="space-y-6 pt-4">
      <div className="flex items-center justify-between">
        <Link href="/support" className="text-[14px] text-muted">Leave</Link>
        <button onClick={hum.on ? hum.stop : hum.start} className="rounded-full border border-line px-4 py-2 text-[13px] text-muted" aria-pressed={hum.on}>
          {hum.on ? "Soft hum: on" : "Soft hum: off"}
        </button>
      </div>
      <h1 className="font-display text-[2.2rem] leading-tight text-text">It&apos;s okay to be awake.</h1>
      <p className="text-[15px] leading-relaxed text-muted">A quiet space for hard evenings. Nothing here moves fast. This isn&apos;t a sleep treatment, just some comfort.</p>

      {track ? (
        <section className="rounded-3xl border border-line p-6" aria-live="polite">
          <p className="text-[12px] uppercase tracking-[0.16em] text-faint">{track.title}</p>
          <p key={step} className="mt-6 min-h-[96px] font-display text-[1.6rem] leading-snug transition-opacity duration-[2000ms]">{track.steps[step]}</p>
          <div className="mt-6 flex justify-between">
            <Button variant="quiet" size="sm" onClick={() => { setTrack(null); setStep(0); }}>Stop</Button>
            {step < track.steps.length - 1 ? (
              <Button variant="quiet" size="sm" onClick={() => setStep(step + 1)}>Next</Button>
            ) : (
              <Button variant="quiet" size="sm" onClick={() => { addMood(3, [], "night"); setTrack(null); setStep(0); }}>Finish</Button>
            )}
          </div>
        </section>
      ) : (
        <ul className="space-y-2.5">
          {nightTracks.map((t) => (
            <li key={t.id}>
              <button onClick={() => setTrack(t)} className="flex w-full items-center justify-between rounded-3xl border border-line px-5 py-4 text-left">
                <span className="text-[16px]">{t.title}</span>
                <span className="text-[13px] text-faint">{t.minutes} min</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="space-y-2.5 rounded-3xl border border-line p-5">
        <label htmlFor="park" className="block text-[15px]">Park a thought for tomorrow</label>
        <p className="text-[13px] text-faint">Write it down so your mind doesn&apos;t have to hold it overnight. It goes to your private journal.</p>
        <textarea id="park" rows={3} value={note} maxLength={2000} onChange={(e) => { setNote(e.target.value); setParked(false); }} className={inputCls} />
        <Button variant="secondary" block disabled={!note.trim()} onClick={park}>Park it</Button>
        {parked && <p role="status" className="text-center text-[13px] text-muted">Parked. It&apos;ll be there in the morning.</p>}
      </section>

      <section className="rounded-3xl border border-line p-5 text-[14px] leading-relaxed text-muted">
        <p className="text-text">A gentle wind-down</p>
        <ul className="mt-2 space-y-1">
          <li>· Phone face-down, out of reach</li>
          <li>· Dim the lights, keep the room cool</li>
          <li>· If you can&apos;t sleep after 20 minutes, get up and do something quiet</li>
        </ul>
      </section>
      <p className="text-center text-[13px] text-faint">In crisis? Call or text <a href="tel:988" className="underline">988</a>, any time.</p>
    </div>
  );
}

/* ============================= Boundary tracker ============================= */

const strategies = ["Rode the wave", "Wrote it down", "Talked to a friend", "Went for a walk", "Put my phone away", "Emergency Pause", "Distracted myself"];

export function BoundaryTracker() {
  const b = useAppState((s) => s.boundary);
  const [editing, setEditing] = useState(!b.mode);
  const [mode, setMode] = useState(b.mode ?? "undecided");
  const [start, setStart] = useState(b.startDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10));
  const [intention, setIntention] = useState(b.intention);
  const [logging, setLogging] = useState<null | "urge_managed" | "contact" | "checked_profile" | "necessary_contact">(null);
  const [strategy, setStrategy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const sum = boundarySummary(b.startDate, b.events);

  function log() {
    if (!logging) return;
    addBoundaryEvent(logging, logging === "urge_managed" ? strategy : null, note.trim() || null);
    setLogging(null);
    setStrategy(null);
    setNote("");
  }

  return (
    <div className="space-y-5">
      {editing ? (
        <section className="card space-y-4 p-5">
          <p className="font-display text-xl">Your boundary</p>
          <div className="flex flex-wrap gap-2">
            {([["no_contact", "No contact"], ["limited", "Limited contact"], ["undecided", "Undecided"]] as const).map(([k, l]) => <Chip key={k} selected={mode === k} onClick={() => setMode(k)}>{l}</Chip>)}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="b-start" className="block text-[13px] font-semibold text-muted">Starting from</label>
            <input id="b-start" type="date" value={start} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setStart(e.target.value)} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="b-int" className="block text-[13px] font-semibold text-muted">My intention, in my own words</label>
            <textarea id="b-int" rows={2} value={intention} maxLength={500} onChange={(e) => setIntention(e.target.value)} placeholder={mode === "limited" ? "e.g. Only talk about the kids' schedule, by text." : "e.g. Give myself space to heal."} className={inputCls} />
          </div>
          <Button block onClick={() => { setBoundarySettings(new Date(start + "T00:00").toISOString(), intention, mode); setEditing(false); }}>Save boundary</Button>
        </section>
      ) : (
        <section className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-faint">{b.mode === "no_contact" ? "No contact" : b.mode === "limited" ? "Limited contact" : "Still deciding"}</p>
              <p className="mt-1 font-display text-[2.6rem] leading-none">{sum.totalDays ?? 0}<span className="ml-2 font-sans text-[15px] text-muted">days since you began</span></p>
            </div>
            <Button variant="quiet" size="sm" onClick={() => setEditing(true)}>Edit</Button>
          </div>
          {b.intention && <p className="mt-3 rounded-2xl bg-surface-2 p-3 font-display text-[16px] italic">&ldquo;{b.intention}&rdquo;</p>}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-sage/10 p-3"><p className="font-display text-2xl">{sum.urgesManaged}</p><p className="text-[12px] text-muted">urges managed</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="font-display text-2xl">{sum.contacts}</p><p className="text-[12px] text-muted">times reached out</p></div>
            <div className="rounded-2xl bg-surface-2 p-3"><p className="font-display text-2xl">{sum.necessary}</p><p className="text-[12px] text-muted">practical contact</p></div>
          </div>
          <p className="mt-3 text-[13px] text-faint">Your count never resets. Reaching out is part of the story, not the end of it.</p>
          {sum.topStrategies.length > 0 && <p className="mt-2 text-[13.5px] text-muted">What&apos;s helped most: {sum.topStrategies.join(", ")}.</p>}
        </section>
      )}

      <section className="space-y-2.5">
        <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-faint">Log a moment</p>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" onClick={() => setLogging("urge_managed")}>I managed an urge</Button>
          <Button variant="secondary" onClick={() => setLogging("contact")}>I reached out</Button>
          <Button variant="secondary" onClick={() => setLogging("checked_profile")}>I checked their profile</Button>
          <Button variant="secondary" onClick={() => setLogging("necessary_contact")}>Practical contact</Button>
        </div>
        {logging && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card space-y-3 p-4">
            {logging === "urge_managed" ? (
              <>
                <p className="font-semibold">Well done. What helped?</p>
                <div className="flex flex-wrap gap-2">{strategies.map((s) => <Chip key={s} selected={strategy === s} onClick={() => setStrategy(s)}>{s}</Chip>)}</div>
              </>
            ) : logging === "necessary_contact" ? (
              <p className="text-[14.5px] text-muted">Practical contact is part of limited-contact boundaries. Logging it helps you notice how it affects you.</p>
            ) : (
              <p className="text-[14.5px] text-muted">Thank you for being honest with yourself. This doesn&apos;t erase anything you&apos;ve built. If it helps, try <Link href="/support/setback" className="font-semibold text-accent underline">setback recovery</Link>.</p>
            )}
            <label htmlFor="b-note" className="sr-only">Note</label>
            <textarea id="b-note" rows={2} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder="A note for yourself (optional, encrypted)" className={inputCls} />
            <div className="flex gap-2"><Button variant="ghost" onClick={() => setLogging(null)}>Cancel</Button><Button block onClick={log}>Save</Button></div>
          </motion.div>
        )}
      </section>

      {b.events.length > 0 && (
        <section>
          <p className="mb-2 text-[13px] font-bold uppercase tracking-[0.14em] text-faint">History</p>
          <ul className="space-y-2">
            {[...b.events].reverse().slice(0, 30).map((e) => (
              <li key={e.id} className="flex items-start gap-3 rounded-2xl bg-surface p-3 text-[14px]">
                <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", e.type === "urge_managed" ? "bg-sage" : e.type === "necessary_contact" ? "bg-champagne" : "bg-rose")} />
                <span className="flex-1">
                  <span className="font-semibold">{{ urge_managed: "Managed an urge", contact: "Reached out", checked_profile: "Checked their profile", necessary_contact: "Practical contact", reflection: "Reflection" }[e.type]}</span>
                  {e.strategy && <span className="text-muted"> · {e.strategy}</span>}
                  {e.note && <span className="block text-muted">{e.note}</span>}
                  <span className="block text-[12px] text-faint">{new Date(e.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                </span>
                <button aria-label="Remove entry" onClick={() => removeBoundaryEvent(e.id)} className="text-faint hover:text-text"><IconTrash size={16} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Notice>Patchup only tracks your own choices. It never monitors anyone else&apos;s accounts, devices, messages or location.</Notice>
    </div>
  );
}

/* ============================= Setback recovery ============================= */

export function SetbackRecovery() {
  const [set, setSet] = useState<ScenarioSet | null>(null);
  const [logged, setLogged] = useState(false);
  const [practice, setPractice] = useState(false);
  useEffect(() => {
    api<{ data: ScenarioSet }>("/api/tools/setback").then((r) => setSet(r.data)).catch(() => setSet(null));
  }, []);
  return (
    <div className="space-y-5">
      <section className="card space-y-3 p-5">
        <p className="font-display text-2xl leading-snug">A setback is not a reset.</p>
        <p className="text-[15px] leading-relaxed text-muted">Maybe you texted them, checked their profile, or met up. It happens to many people. Your progress in Patchup hasn&apos;t gone anywhere.</p>
        <ol className="space-y-2 text-[15px]">
          <li><strong>1. Pause.</strong> Take three slow breaths before doing anything else.</li>
          <li><strong>2. Be kind.</strong> What would you say to a friend right now? Say it to yourself.</li>
          <li><strong>3. Get curious.</strong> What were you needing? Comfort, closure, connection?</li>
          <li><strong>4. Choose one next step.</strong> Something small that looks after you.</li>
        </ol>
        {!logged ? (
          <Button variant="secondary" block onClick={() => { addBoundaryEvent("contact", null, null); setLogged(true); }}>Log it in my boundary tracker</Button>
        ) : (
          <p role="status" className="text-center text-[14px] text-sage">Logged. Your days and progress stay as they were.</p>
        )}
      </section>
      <ButtonLink href="/pause" variant="secondary" block>Open Emergency Pause</ButtonLink>
      {!practice ? (
        <Button variant="quiet" block onClick={() => setPractice(true)}>Practise common setback moments</Button>
      ) : set ? (
        <NextStep set={set} day={null} onComplete={() => setPractice(false)} />
      ) : (
        <Skeleton className="h-40" />
      )}
    </div>
  );
}
