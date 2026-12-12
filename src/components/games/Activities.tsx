"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Chip, Spinner, inputCls } from "@/components/ui";
import { IconCheck, IconShield } from "@/components/ui/icons";
import { api, getGame, logSession, saveGame } from "@/lib/client/actions";
import { uid, useAppState } from "@/lib/client/store";
import { boundarySummary, completedDays } from "@/lib/journey";
import { DoneBar, Stage, type GameProps } from "./common";

/* ======================== Day 1 · Feelings and one need ======================== */

const feelings = ["Heartbroken", "Lonely", "Anxious", "Angry", "Numb", "Confused", "Relieved", "Ashamed", "Exhausted", "Hopeful", "Empty", "Restless"];
const needs = ["Rest", "Food and water", "Fresh air", "To talk to someone", "Comfort", "Quiet", "Distraction", "To cry it out", "Movement", "Sleep"];
const needActions: Record<string, string> = {
  Rest: "Lie down for 15 minutes with no screen.",
  "Food and water": "Drink a full glass of water and eat something simple.",
  "Fresh air": "Step outside or open a window for five minutes.",
  "To talk to someone": "Send one message to someone who feels safe.",
  Comfort: "Wrap up in something warm and make a hot drink.",
  Quiet: "Put your phone on Do Not Disturb for 30 minutes.",
  Distraction: "Watch or listen to something familiar and light.",
  "To cry it out": "Find a private space and let it come. Tears are allowed.",
  Movement: "Walk around the block, or stretch for five minutes.",
  Sleep: "Start winding down 30 minutes earlier tonight.",
};

export function FeelingsNeed({ day, onComplete }: GameProps) {
  const [sel, setSel] = useState<string[]>([]);
  const [need, setNeed] = useState<string | null>(null);
  return (
    <Stage className="space-y-5">
      <div>
        <p className="mb-2.5 text-[15px] font-semibold">Right now, I feel…</p>
        <div className="flex flex-wrap gap-2">
          {feelings.map((f) => <Chip key={f} selected={sel.includes(f)} onClick={() => setSel((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]))}>{f}</Chip>)}
        </div>
      </div>
      <AnimatePresence>
        {sel.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mb-1 text-[14px] text-muted">It makes sense to feel {sel.slice(0, 2).join(" and ").toLowerCase()}{sel.length > 2 ? ", and more" : ""} right now.</p>
            <p className="mb-2.5 mt-4 text-[15px] font-semibold">One thing I need today is…</p>
            <div className="flex flex-wrap gap-2">
              {needs.map((n) => <Chip key={n} selected={need === n} onClick={() => setNeed(n)}>{n}</Chip>)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {need && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl border border-accent/40 bg-accent/10 p-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-accent">Your small plan</p>
            <p className="mt-2 font-display text-xl leading-snug">{needActions[need]}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <DoneBar disabled={!need} onClick={() => { saveGame("dayNeeds", [...getGame<unknown[]>("dayNeeds", []), { feelings: sel, need, at: new Date().toISOString() }]); logSession("feelings-need", day); onComplete(); }} />
    </Stage>
  );
}

/* ============================ Day 2 · Urge map ============================ */

const chain = [
  { key: "trigger", q: "What happened just before?", opts: ["Late at night", "Saw something on social media", "Heard a song", "Felt lonely", "Had a few drinks", "Saw their name"] },
  { key: "feeling", q: "What did you feel?", opts: ["Lonely", "Anxious", "Sad", "Jealous", "Angry", "Bored"] },
  { key: "urge", q: "What did you want to do?", opts: ["Text them", "Check their profile", "Look at old photos", "Call them", "Drive past their place", "Ask friends about them"] },
  { key: "alt", q: "What could you do instead next time?", opts: ["Ride the Wave for 2 minutes", "Write an unsent letter", "Text a friend", "Move my phone away", "Go for a short walk", "Open Emergency Pause"] },
] as const;

export function UrgeMap({ day, onComplete }: GameProps) {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState("");
  const step = chain.findIndex((c) => !vals[c.key]);
  const cur = step === -1 ? null : chain[step];
  return (
    <Stage className="space-y-5">
      <ol className="relative space-y-3" aria-label="Your urge map">
        {chain.map((c, i) => (
          <li key={c.key} className="flex items-center gap-3">
            <span className={clsx("grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-bold transition-colors", vals[c.key] ? "bg-accent text-accent-ink" : i === step ? "border-2 border-accent text-accent" : "bg-surface-3 text-faint")}>{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-faint">{["Trigger", "Feeling", "Urge", "Instead"][i]}</p>
              <p className={clsx("truncate text-[15px]", vals[c.key] ? "text-text" : "text-faint")}>{vals[c.key] ?? "…"}</p>
            </div>
            {vals[c.key] && <button className="ml-auto text-[12px] font-semibold text-muted" onClick={() => setVals((v) => Object.fromEntries(Object.entries(v).filter(([k]) => chain.findIndex((x) => x.key === k) < i)))}>Change</button>}
          </li>
        ))}
      </ol>
      {cur && (
        <motion.div key={cur.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 rounded-2xl bg-surface-2 p-4">
          <p className="font-semibold">{cur.q}</p>
          <div className="flex flex-wrap gap-2">{cur.opts.map((o) => <Chip key={o} onClick={() => setVals((v) => ({ ...v, [cur.key]: o }))}>{o}</Chip>)}</div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) { setVals((v) => ({ ...v, [cur.key]: custom.trim() })); setCustom(""); } }}>
            <label htmlFor="urge-custom" className="sr-only">Your own answer</label>
            <input id="urge-custom" value={custom} maxLength={80} onChange={(e) => setCustom(e.target.value)} placeholder="Something else…" className={inputCls} />
            <Button type="submit" variant="secondary" disabled={!custom.trim()}>Add</Button>
          </form>
        </motion.div>
      )}
      {!cur && (
        <p className="rounded-2xl bg-sage/10 p-4 text-[15px] leading-relaxed">
          When <strong>{vals.trigger?.toLowerCase()}</strong> and I feel <strong>{vals.feeling?.toLowerCase()}</strong>, I may want to <strong>{vals.urge?.toLowerCase()}</strong>. Next time, I can try: <strong>{vals.alt?.toLowerCase()}</strong>.
        </p>
      )}
      <DoneBar disabled={!!cur} onClick={() => { saveGame("urgeMaps", [...getGame<unknown[]>("urgeMaps", []), { ...vals, at: new Date().toISOString() }]); logSession("urge-map", day); onComplete(); }} />
    </Stage>
  );
}

/* ========================= Day 8 · Thought Detective ========================= */

const commonThoughts = ["I'll never find anyone like them.", "It was all my fault.", "They never really loved me.", "Everyone is judging me.", "I can't cope without them."];
const againstPrompts = ["Has there been a time this wasn't true?", "What would a good friend say?", "Am I mixing up a feeling with a fact?", "Is there another explanation?"];

export function ThoughtDetective({ day, onComplete }: GameProps) {
  const [step, setStep] = useState(0);
  const [thought, setThought] = useState("");
  const [before, setBefore] = useState(70);
  const [forE, setForE] = useState<string[]>([]);
  const [against, setAgainst] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [balanced, setBalanced] = useState("");
  const [after, setAfter] = useState(50);
  const add = (list: string[], set: (v: string[]) => void) => { if (draft.trim()) { set([...list, draft.trim()]); setDraft(""); } };
  const titles = ["The thought", "How strongly?", "Evidence for", "Evidence against", "A fairer thought", "Case notes"];

  return (
    <Stage className="space-y-5">
      <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-faint">
        <span className="grid size-6 place-items-center rounded-full bg-accent/15 text-accent">{step + 1}</span>{titles[step]}
      </div>
      {step === 0 && (
        <div className="space-y-3">
          <label htmlFor="td-thought" className="block font-display text-xl">What thought keeps returning?</label>
          <textarea id="td-thought" rows={2} value={thought} maxLength={200} onChange={(e) => setThought(e.target.value)} className={inputCls} />
          <div className="flex flex-wrap gap-2">{commonThoughts.map((t) => <Chip key={t} onClick={() => setThought(t)}>{t}</Chip>)}</div>
          <Button block disabled={!thought.trim()} onClick={() => setStep(1)}>Investigate</Button>
        </div>
      )}
      {step === 1 && (
        <div className="space-y-4">
          <p className="font-display text-xl">&ldquo;{thought}&rdquo;</p>
          <label htmlFor="td-before" className="flex justify-between text-[14px] font-semibold"><span>How much do you believe it right now?</span><span className="text-accent">{before}%</span></label>
          <input id="td-before" type="range" min={0} max={100} step={5} value={before} onChange={(e) => setBefore(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          <Button block onClick={() => setStep(2)}>Next</Button>
        </div>
      )}
      {(step === 2 || step === 3) && (
        <div className="space-y-3">
          <p className="text-[15px] font-semibold">{step === 2 ? "What makes this thought feel true? (facts, not fears)" : "What doesn't quite fit the thought?"}</p>
          {step === 3 && <div className="flex flex-wrap gap-2">{againstPrompts.map((p) => <span key={p} className="rounded-full bg-surface-2 px-3 py-1.5 text-[12.5px] text-muted">{p}</span>)}</div>}
          <ul className="space-y-1.5">{(step === 2 ? forE : against).map((e, i) => <li key={i} className="rounded-xl bg-surface-2 px-3 py-2 text-[14.5px]">{e}</li>)}</ul>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); step === 2 ? add(forE, setForE) : add(against, setAgainst); }}>
            <label htmlFor="td-ev" className="sr-only">Add evidence</label>
            <input id="td-ev" value={draft} maxLength={160} onChange={(e) => setDraft(e.target.value)} placeholder="Add a piece of evidence" className={inputCls} />
            <Button type="submit" variant="secondary" disabled={!draft.trim()}>Add</Button>
          </form>
          <Button block disabled={step === 3 && against.length === 0} onClick={() => { setDraft(""); setStep(step + 1); }}>{step === 2 && forE.length === 0 ? "Skip" : "Next"}</Button>
        </div>
      )}
      {step === 4 && (
        <div className="space-y-3">
          <p className="text-[15px] font-semibold">Write a more balanced version. It doesn&apos;t need to be positive, just fair.</p>
          <p className="text-[13px] text-muted">Try: &ldquo;Even though…, it&apos;s also true that…&rdquo;</p>
          <label htmlFor="td-bal" className="sr-only">Balanced thought</label>
          <textarea id="td-bal" rows={3} value={balanced} maxLength={300} onChange={(e) => setBalanced(e.target.value)} className={inputCls} />
          <label htmlFor="td-after" className="flex justify-between text-[14px] font-semibold"><span>Now, how much do you believe the original thought?</span><span className="text-accent">{after}%</span></label>
          <input id="td-after" type="range" min={0} max={100} step={5} value={after} onChange={(e) => setAfter(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
          <Button block disabled={!balanced.trim()} onClick={() => setStep(5)}>Close the case</Button>
        </div>
      )}
      {step === 5 && (
        <div className="space-y-3">
          <div className="rounded-3xl border border-line bg-surface-2 p-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-faint">Original</p>
            <p className="mt-1 text-muted line-through decoration-faint/60">{thought}</p>
            <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.14em] text-sage">Balanced</p>
            <p className="mt-1 font-display text-xl leading-snug">{balanced}</p>
            <p className="mt-4 text-[13px] text-muted">Belief: {before}% → {after}%. {after < before ? "A little looser." : "Still strong, and that's okay. Practising this tends to help over time."}</p>
          </div>
          <DoneBar onClick={() => { saveGame("thoughts", [...getGame<unknown[]>("thoughts", []), { thought, before, forE, against, balanced, after, at: new Date().toISOString() }]); logSession("thought-detective", day); onComplete(); }} />
        </div>
      )}
    </Stage>
  );
}

/* ======================= Day 5 · Digital boundary challenge ======================= */

const digital = [
  { id: "mute", label: "Mute their stories and posts", detail: "They won't be notified." },
  { id: "archive", label: "Archive your chat thread", detail: "Out of sight, not deleted." },
  { id: "photos", label: "Move photos into a hidden album", detail: "Decide what to keep later." },
  { id: "notif", label: "Turn off notifications from them", detail: "No surprise pings." },
  { id: "search", label: "Clear their name from search history", detail: "Fewer autocomplete triggers." },
  { id: "mutuals", label: "Mute a few mutual accounts for now", detail: "Temporary is fine." },
  { id: "block", label: "Block, if that's right for you", detail: "Especially if contact feels unsafe." },
];

export function DigitalBoundary({ day, onComplete }: GameProps) {
  const [done, setDone] = useState<string[]>(getGame<{ done: string[] }>("digitalBoundaries", { done: [] }).done);
  const pct = done.length / digital.length;
  return (
    <Stage className="space-y-5">
      <div className="flex items-center gap-4">
        <div className="relative grid size-20 shrink-0 place-items-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0" aria-hidden>
            <circle cx="40" cy="40" r="34" stroke="var(--line-strong)" strokeWidth="5" fill="none" />
            <motion.circle cx="40" cy="40" r="34" stroke="var(--sage)" strokeWidth="5" fill="none" strokeLinecap="round" transform="rotate(-90 40 40)" initial={false} animate={{ pathLength: pct }} transition={{ duration: 0.6 }} />
          </svg>
          <IconShield size={28} className="text-sage" />
        </div>
        <p className="text-[14.5px] text-muted">Choose what feels right. Nothing is sent to them, and you can undo any of it later.</p>
      </div>
      <ul className="space-y-2">
        {digital.map((d) => {
          const on = done.includes(d.id);
          return (
            <li key={d.id}>
              <button onClick={() => setDone((x) => (on ? x.filter((y) => y !== d.id) : [...x, d.id]))} aria-pressed={on} className={clsx("flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all", on ? "border-sage/50 bg-sage/10" : "border-line bg-surface hover:border-line-strong")}>
                <span className={clsx("grid size-7 shrink-0 place-items-center rounded-full border", on ? "border-sage bg-sage text-bg" : "border-line-strong")}>{on && <IconCheck size={16} />}</span>
                <span><span className="block text-[15px] font-semibold">{d.label}</span><span className="block text-[13px] text-muted">{d.detail}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
      <DoneBar disabled={done.length === 0} note="Choose at least one." onClick={() => { saveGame("digitalBoundaries", { done, at: new Date().toISOString() }); logSession("digital-boundary", day); onComplete(); }} />
    </Stage>
  );
}

/* ========================= Milestone reflections (7/14/21) ========================= */

const tools = [
  { id: "pause", label: "Emergency Pause" }, { id: "wave", label: "Ride the Wave" }, { id: "detective", label: "Thought Detective" },
  { id: "journal", label: "Private journal" }, { id: "letters", label: "Unsent letters" }, { id: "garden", label: "Little Garden" },
  { id: "night", label: "Night Comfort" }, { id: "compassion", label: "My kind message" }, { id: "boundaries", label: "Boundary tracker" },
];
const carry = ["Being gentler with myself", "Noticing my triggers", "Reaching out to friends", "Putting my phone away at night", "Small daily wins", "Letting feelings pass", "Protecting my feed"];

export function Milestone({ day, onComplete, week, withToolSelection }: GameProps & { week: 1 | 2 | 3; withToolSelection?: boolean }) {
  const s = useAppState((x) => x);
  const days = completedDays(s.progress).filter((d) => d <= week * 7);
  const b = boundarySummary(s.boundary.startDate, s.boundary.events);
  const games = new Set(s.sessions.map((x) => x.game)).size;
  const [picked, setPicked] = useState<string[]>([]);
  const [pins, setPins] = useState<string[]>(getGame<string[]>("pinnedTools", []));
  const stats = [
    { n: days.length, l: days.length === 1 ? "day explored" : "days explored" },
    { n: s.moods.length, l: "check-ins" },
    { n: games, l: "activities tried" },
    { n: b.urgesManaged, l: "urges ridden out" },
  ];
  return (
    <Stage className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5">
        {stats.map((x, i) => (
          <motion.div key={x.l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="rounded-2xl bg-surface-2 p-4">
            <p className="font-display text-3xl">{x.n}</p>
            <p className="text-[13px] text-muted">{x.l}</p>
          </motion.div>
        ))}
      </div>
      <p className="text-[13.5px] text-muted">These aren&apos;t scores. They&apos;re a record of you showing up. Days you skipped don&apos;t count against you.</p>
      <div>
        <p className="mb-2 text-[15px] font-semibold">What do you want to carry forward?</p>
        <div className="flex flex-wrap gap-2">{carry.map((c) => <Chip key={c} selected={picked.includes(c)} onClick={() => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))}>{c}</Chip>)}</div>
      </div>
      {withToolSelection && (
        <div>
          <p className="mb-2 text-[15px] font-semibold">Pin up to three tools to the top of Support</p>
          <div className="flex flex-wrap gap-2">
            {tools.map((t) => <Chip key={t.id} selected={pins.includes(t.id)} disabled={!pins.includes(t.id) && pins.length >= 3} onClick={() => setPins((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]))}>{t.label}</Chip>)}
          </div>
        </div>
      )}
      <DoneBar onClick={() => { if (withToolSelection) saveGame("pinnedTools", pins); const r = getGame<Record<string, unknown>>("reflections", {}); saveGame("reflections", { ...r, [`milestone-${week}`]: { answers: picked, savedAt: new Date().toISOString() } }); logSession("milestone", day); onComplete(); }} />
    </Stage>
  );
}

/* ======================== Day 10 · Compassion builder ======================== */

type Fragments = { openers: string[]; commonHumanity: string[]; kindness: string[]; encouragement: string[] };

export function CompassionBuilder({ day, onComplete }: GameProps) {
  const [frag, setFrag] = useState<Fragments | null>(null);
  const [error, setError] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  const [text, setText] = useState("");
  useEffect(() => {
    api<{ data?: Fragments }>("/api/tools/compassion").then((r) => (r.data ? setFrag(r.data) : setError(true))).catch(() => setError(true));
  }, []);
  if (error) return <Stage><p className="text-muted">Couldn&apos;t load this activity. Please try again.</p></Stage>;
  if (!frag) return <Stage><Spinner /></Stage>;
  const groups: [keyof Fragments, string][] = [["openers", "Notice the pain"], ["commonHumanity", "You're not alone"], ["kindness", "Offer kindness"], ["encouragement", "A word of encouragement"]];
  const stage = picks.length;
  return (
    <Stage className="space-y-5">
      <div className="min-h-[120px] rounded-3xl border border-line bg-surface-2 p-5">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-faint">My message to me</p>
        {stage < 4 ? (
          <p className="mt-2 font-display text-xl leading-snug">{picks.join(" ") || <span className="text-faint">Choose a sentence below…</span>}</p>
        ) : (
          <>
            <label htmlFor="comp" className="sr-only">Edit your message</label>
            <textarea id="comp" rows={5} value={text} maxLength={800} onChange={(e) => setText(e.target.value)} className="mt-2 w-full resize-none bg-transparent font-display text-xl leading-snug focus:outline-none" />
          </>
        )}
      </div>
      {stage < 4 && (
        <motion.div key={stage} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
          <p className="text-[14px] font-semibold">{stage + 1}. {groups[stage][1]}</p>
          {frag[groups[stage][0]].map((f) => (
            <button key={f} onClick={() => { const next = [...picks, f]; setPicks(next); if (next.length === 4) setText(next.join(" ")); }} className="block min-h-12 w-full rounded-2xl border border-line bg-surface px-4 py-3 text-left text-[15px] hover:border-accent/60">{f}</button>
          ))}
        </motion.div>
      )}
      {stage === 4 && <p className="text-[13px] text-muted">Change any words so it sounds like you. We&apos;ll keep it in Support for hard moments.</p>}
      <DoneBar disabled={stage < 4 || !text.trim()} onClick={() => { saveGame("compassion", { text, at: new Date().toISOString() }); logSession("compassion-builder", day); onComplete(); }} />
    </Stage>
  );
}

/* ======================== Day 19 · Social reconnect ======================== */

const templates = [
  "Hey! I was just thinking about you. How have you been?",
  "I've been a bit quiet lately, sorry. Would love to catch up soon if you're free.",
  "This made me think of you 😊 Hope your week's going okay.",
  "Are you around this weekend? Coffee or a walk would be lovely.",
];

export function SocialReconnect({ day, onComplete }: GameProps) {
  const [who, setWho] = useState("");
  const [msg, setMsg] = useState(templates[0]);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <Stage className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="who" className="block text-[14px] font-semibold">Who comes to mind? (a first name or nickname)</label>
        <input id="who" value={who} maxLength={40} onChange={(e) => setWho(e.target.value)} className={inputCls} />
      </div>
      <div className="space-y-2">
        <p className="text-[14px] font-semibold">Pick a low-pressure message</p>
        {templates.map((t) => (
          <button key={t} onClick={() => setMsg(t)} aria-pressed={msg === t} className={clsx("block w-full rounded-2xl border px-4 py-3 text-left text-[15px]", msg === t ? "border-accent bg-accent/10" : "border-line bg-surface")}>{t}</button>
        ))}
        <label htmlFor="msg" className="sr-only">Edit message</label>
        <textarea id="msg" rows={2} value={msg} maxLength={300} onChange={(e) => setMsg(e.target.value)} className={inputCls} />
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" block onClick={async () => { try { await navigator.clipboard.writeText(msg); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Copied" : "Copy message"}</Button>
        <a href={`sms:?&body=${encodeURIComponent(msg)}`} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-line bg-surface-2 text-[15px] font-semibold">Open Messages</a>
      </div>
      <p className="text-[12.5px] text-faint">Patchup never sends messages for you. You send it from your own phone, when you&apos;re ready.</p>
      <button onClick={() => setSent(!sent)} aria-pressed={sent} className={clsx("flex w-full items-center gap-3 rounded-2xl border p-4 text-left", sent ? "border-sage/50 bg-sage/10" : "border-line")}>
        <span className={clsx("grid size-7 place-items-center rounded-full border", sent ? "border-sage bg-sage text-bg" : "border-line-strong")}>{sent && <IconCheck size={16} />}</span>
        <span className="text-[15px] font-semibold">I sent it (or I will today)</span>
      </button>
      <DoneBar disabled={!who.trim()} onClick={() => { saveGame("socialReconnect", [...getGame<unknown[]>("socialReconnect", []), { who, sent, at: new Date().toISOString() }]); logSession("social-reconnect", day); onComplete(); }} />
    </Stage>
  );
}

/* ======================= Day 27 · Leaves on a stream ======================= */

export function Defusion({ day, onComplete }: GameProps) {
  const [text, setText] = useState("");
  const [frame, setFrame] = useState(true);
  const [leaves, setLeaves] = useState<{ id: string; t: string }[]>([]);
  const [count, setCount] = useState(0);
  function release() {
    const t = text.trim();
    if (!t) return;
    const id = uid();
    setLeaves((l) => [...l, { id, t: frame ? `I'm having the thought that ${t.charAt(0).toLowerCase()}${t.slice(1)}` : t }]);
    setCount((c) => c + 1);
    setText("");
    setTimeout(() => setLeaves((l) => l.filter((x) => x.id !== id)), 14_000);
  }
  return (
    <Stage className="space-y-5 p-0">
      <div className="relative h-[220px] overflow-hidden rounded-t-[var(--radius-card)] bg-gradient-to-b from-surface-2 to-[color-mix(in_oklab,var(--sage)_18%,var(--surface))]">
        <svg viewBox="0 0 340 220" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {[60, 110, 160].map((y, i) => <path key={y} d={`M0 ${y} C 80 ${y - 10} 160 ${y + 12} 340 ${y - 4}`} stroke="var(--sage)" strokeOpacity={0.25 - i * 0.05} strokeWidth="1.5" fill="none" strokeDasharray="8 10" style={{ animation: `drift ${18 + i * 4}s linear infinite` }} />)}
        </svg>
        <AnimatePresence>
          {leaves.map((l, i) => (
            <motion.div
              key={l.id}
              initial={{ x: -40, opacity: 0, rotate: -8 }}
              animate={{ x: 380, opacity: [0, 1, 1, 0], rotate: [-8, 4, -4, 6] }}
              transition={{ duration: 14, ease: "linear" }}
              className="absolute left-0 flex max-w-[230px] items-center gap-2 rounded-[60%_10%_60%_10%] bg-[color-mix(in_oklab,var(--sage)_55%,var(--surface))] px-4 py-2.5 text-[12.5px] leading-snug text-text shadow"
              style={{ top: 30 + (i % 3) * 55 }}
            >
              {l.t}
            </motion.div>
          ))}
        </AnimatePresence>
        {leaves.length === 0 && <p className="absolute inset-0 grid place-items-center px-8 text-center text-[14px] text-muted">The stream is quiet. Place a thought on a leaf below.</p>}
        <p className="sr-only" aria-live="polite">{count ? `${count} thoughts placed on leaves` : ""}</p>
      </div>
      <div className="space-y-4 px-5 pb-5">
        <form onSubmit={(e) => { e.preventDefault(); release(); }} className="space-y-2">
          <label htmlFor="leaf" className="block text-[14px] font-semibold">A thought or question that keeps returning</label>
          <div className="flex gap-2">
            <input id="leaf" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder="e.g. they never really cared" className={inputCls} />
            <Button type="submit" variant="secondary" disabled={!text.trim()}>Place</Button>
          </div>
        </form>
        <label className="flex items-center gap-3 text-[14px] text-muted">
          <input type="checkbox" checked={frame} onChange={(e) => setFrame(e.target.checked)} className="size-5 accent-[var(--accent)]" />
          Add &ldquo;I&apos;m having the thought that…&rdquo;
        </label>
        <p className="text-[13.5px] leading-relaxed text-muted">You don&apos;t need to push the thought away or answer it. Just notice it, place it, and watch it go. If it comes back, that&apos;s normal. Place it again.</p>
        <DoneBar disabled={count < 2} note="Place at least two thoughts." onClick={() => { saveGame("defusion", { count: getGame<{ count: number }>("defusion", { count: 0 }).count + count }); logSession("leaves-on-a-stream", day); onComplete(); }} />
      </div>
    </Stage>
  );
}

/* ========================= Day 29 · Support toolkit ========================= */

export type Toolkit = { tools: string[]; people: string[]; signs: string[]; plan: string; professional: boolean };
const signs = ["Checking their profile again", "Not sleeping", "Skipping meals", "Pulling away from friends", "Drinking more", "Replaying conversations", "Feeling hopeless"];

export function ToolkitBuilder({ day, onComplete }: GameProps) {
  const saved = getGame<Toolkit>("toolkit", { tools: [], people: [], signs: [], plan: "", professional: false });
  const [k, setK] = useState<Toolkit>(saved);
  const [person, setPerson] = useState("");
  const toggle = (key: "tools" | "signs", v: string) => setK((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : [...x[key], v] }));
  return (
    <Stage className="space-y-6">
      <section className="space-y-2">
        <p className="text-[15px] font-semibold">1. Tools that help me</p>
        <div className="flex flex-wrap gap-2">{tools.map((t) => <Chip key={t.id} selected={k.tools.includes(t.id)} onClick={() => toggle("tools", t.id)}>{t.label}</Chip>)}</div>
      </section>
      <section className="space-y-2">
        <p className="text-[15px] font-semibold">2. People I can reach out to</p>
        <div className="flex flex-wrap gap-2">{k.people.map((p) => <Chip key={p} selected onClick={() => setK((x) => ({ ...x, people: x.people.filter((y) => y !== p) }))}>{p} ×</Chip>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (person.trim()) { setK((x) => ({ ...x, people: [...x.people, person.trim()] })); setPerson(""); } }}>
          <label htmlFor="tk-person" className="sr-only">Add a person</label>
          <input id="tk-person" value={person} maxLength={40} onChange={(e) => setPerson(e.target.value)} placeholder="A name" className={inputCls} />
          <Button type="submit" variant="secondary" disabled={!person.trim()}>Add</Button>
        </form>
      </section>
      <section className="space-y-2">
        <p className="text-[15px] font-semibold">3. My early warning signs</p>
        <div className="flex flex-wrap gap-2">{signs.map((s) => <Chip key={s} selected={k.signs.includes(s)} onClick={() => toggle("signs", s)}>{s}</Chip>)}</div>
      </section>
      <section className="space-y-2">
        <label htmlFor="tk-plan" className="block text-[15px] font-semibold">4. When things get hard, I will…</label>
        <textarea id="tk-plan" rows={3} value={k.plan} maxLength={600} onChange={(e) => setK((x) => ({ ...x, plan: e.target.value }))} className={inputCls} />
      </section>
      <label className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4 text-[14px]">
        <input type="checkbox" checked={k.professional} onChange={(e) => setK((x) => ({ ...x, professional: e.target.checked }))} className="mt-0.5 size-5 accent-[var(--accent)]" />
        <span>If my warning signs last for more than two weeks, or I feel unsafe, I&apos;ll contact a professional or call/text 988. <Link href="/safety" className="underline">Resources</Link></span>
      </label>
      <DoneBar disabled={k.tools.length === 0} onClick={() => { saveGame("toolkit", k); saveGame("pinnedTools", k.tools.slice(0, 3)); logSession("toolkit", day); onComplete(); }} />
    </Stage>
  );
}

export { tools as toolCatalogue };
