"use client";

import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { HeroArt, Logo, Pip } from "@/components/layout/Art";
import { useSession } from "@/components/layout/Providers";
import { Button, Field, OptionCard, ProgressDots, inputCls, Notice } from "@/components/ui";
import { GoogleButton, OrDivider } from "@/components/ui/GoogleButton";
import { IconBack, IconCheck } from "@/components/ui/icons";
import { api, setBoundarySettings, setPrefs } from "@/lib/client/actions";
import { flush, useAppState } from "@/lib/client/store";

const reasons = [
  "I recently experienced a breakup.",
  "I'm struggling to stop contacting someone.",
  "I keep thinking about my past relationship.",
  "I feel lonely.",
  "I want to rebuild my confidence.",
  "I want to focus on myself again.",
];
const difficulties = [
  "Urges to text or check on them",
  "Overthinking, especially at night",
  "Loneliness",
  "Sleep and daily routine",
  "Feeling rejected or not enough",
  "Anger",
  "Social media and mutual friends",
  "Practical ties (kids, home, work)",
];
const boundaryOptions = [
  { id: "no_contact", title: "I prefer no contact", detail: "Taking space from them completely, for now." },
  { id: "limited", title: "I need limited contact", detail: "For practical reasons like children, housing or work." },
  { id: "undecided", title: "I haven't decided", detail: "That's okay. You can choose later." },
] as const;
const lengths = [
  { id: "one_minute", title: "One minute", detail: "On the hardest days, just the essentials." },
  { id: "short", title: "About 5 minutes", detail: "A lighter version of each day." },
  { id: "standard", title: "8–12 minutes", detail: "The full experience. Recommended." },
] as const;

const STEPS = 7;

export default function Onboarding() {
  const router = useRouter();
  const { me, refresh, loading } = useSession();
  const prefs = useAppState((s) => s.prefs);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [selReasons, setSelReasons] = useState<string[]>(prefs.reasons ?? []);
  const [selDiff, setSelDiff] = useState<string[]>(prefs.difficulties ?? []);
  const [boundary, setBoundary] = useState<(typeof boundaryOptions)[number]["id"] | null>(prefs.boundaryMode ?? null);
  const [length, setLength] = useState<(typeof lengths)[number]["id"]>(prefs.sessionLength ?? "standard");
  const [reminder, setReminder] = useState<string>(prefs.reminderTime ?? "");
  const [name, setName] = useState(prefs.name ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adult, setAdult] = useState(!!prefs.ageConfirmedAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const starting = useRef(false);

  useEffect(() => {
    if (!loading && me?.user && prefs.onboarded && !starting.current) router.replace("/today");
  }, [loading, me, prefs.onboarded, router]);

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setError(null);
    setStep(n);
    window.scrollTo({ top: 0 });
  };
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function saveAnswers() {
    setPrefs({
      reasons: selReasons,
      difficulties: selDiff,
      boundaryMode: boundary ?? "undecided",
      sessionLength: length,
      reminderTime: reminder || null,
      ...(name.trim() ? { name: name.trim() } : {}),
    });
    setBoundarySettings(null, "", boundary ?? "undecided");
  }

  async function createAccount(kind: "signup" | "anonymous") {
    setBusy(true);
    setError(null);
    try {
      saveAnswers();
      let res: { ok: boolean; message?: string } | undefined;
      if (!me?.user || (kind === "signup" && me.user.isAnonymous)) {
        res = await api<{ ok: boolean; message?: string }>("/api/auth", {
          body: kind === "signup" ? { action: "signup", email, password } : { action: "anonymous" },
        });
        if (res.message) setInfo(res.message);
      }
      const fresh = await refresh();
      if (!fresh?.user) {
        // Account created but no session yet (email confirmation pending): say so instead of failing.
        if (kind === "signup" && res?.message) return;
        throw new Error("We couldn't start your session. Please try again.");
      }
      go(6);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  /** Keeps answers: starts a guest session first if needed, so Google can be linked to it. */
  async function beforeGoogle() {
    saveAnswers();
    setPrefs({ onboarded: true });
    if (!me?.user) {
      await api("/api/auth", { body: { action: "anonymous" } });
      await refresh();
    }
    await flush();
  }

  function begin() {
    starting.current = true;
    setPrefs({ onboarded: true });
    router.push("/journey/1");
  }

  const canNext = [true, selReasons.length > 0, true, !!boundary, true, true, true][step];

  return (
    <div data-ground={(["pink", "yellow", "sky", "mint", "lilac", "coral", "yellow"] as const)[step]} className="relative z-10 mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pb-8">
      <div className="flex min-h-16 items-center gap-3">
        {step > 0 && step < 6 ? (
          <button onClick={() => go(step - 1)} aria-label="Back" className="grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2">
            <IconBack />
          </button>
        ) : (
          <Link href="/" className="flex items-center gap-2" aria-label={`${brand.shortName} home`}>
            <Logo className="size-8" />
          </Link>
        )}
        <div className="flex-1">{step > 0 && <ProgressDots total={STEPS} current={step} label="Onboarding progress" />}</div>
        <Link href="/pause" className="text-[14px] font-bold">Pause</Link>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <m.div
          key={step}
          custom={dir}
          initial={{ opacity: 0, x: dir * 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -28 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-1 flex-col"
        >
          {step === 0 && (
            <div className="flex flex-1 flex-col">
              <HeroArt className="-mx-5 mt-1 w-[calc(100%+2.5rem)] max-w-none" />
              <h1 className="mt-6 font-display text-[2.9rem] leading-[0.95]">{brand.tagline.split(/(patch-up)/).map((t, i) => (t === "patch-up" ? <span key={i} className="whitespace-nowrap">{t}</span> : t))}</h1>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">
                {brand.shortName} is a private 30-day journey for the days after a breakup. Each day has a short idea, an interactive exercise and one small real-world step. Go at your own pace. Nothing resets.
              </p>
              <p className="mt-3 text-[13px] text-faint">A self-help companion, not a substitute for professional care.</p>
              <div className="mt-auto pt-8">
                <label htmlFor="age-confirm" className="mb-4 flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug">
                  <input
                    id="age-confirm"
                    type="checkbox"
                    checked={adult}
                    onChange={(e) => setAdult(e.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent,#2a47e8)]"
                  />
                  <span>
                    I confirm I&apos;m 18 or older and agree to the <Link href="/terms" className="font-semibold underline">Terms</Link> and <Link href="/privacy" className="font-semibold underline">Privacy Notice</Link>.
                  </span>
                </label>
                <Button
                  size="lg"
                  block
                  disabled={!adult}
                  onClick={() => {
                    if (!prefs.ageConfirmedAt) setPrefs({ ageConfirmedAt: new Date().toISOString() });
                    go(1);
                  }}
                >
                  Let&apos;s begin
                </Button>
                {!adult && <p className="mt-2 text-center text-[12.5px] text-faint">{brand.shortName} is for adults only.</p>}
                <p className="mt-4 text-center text-[14px] text-muted">
                  Already have an account? <Link href="/signin" className="font-semibold text-accent">Sign in</Link>
                </p>
              </div>
            </div>
          )}

          {step === 1 && (
            <Section title="What brings you here?" sub="Choose any that fit. This helps us shape your days.">
              <div className="space-y-2.5" role="group" aria-label="Reasons">
                {reasons.map((r) => (
                  <OptionCard key={r} title={r} selected={selReasons.includes(r)} onClick={() => toggle(selReasons, setSelReasons, r)} />
                ))}
              </div>
            </Section>
          )}

          {step === 2 && (
            <Section title="What feels difficult right now?" sub="Select as many as you like, or skip. You can change this later.">
              <div className="space-y-2.5" role="group" aria-label="Difficulties">
                {difficulties.map((r) => (
                  <OptionCard key={r} title={r} selected={selDiff.includes(r)} onClick={() => toggle(selDiff, setSelDiff, r)} />
                ))}
              </div>
            </Section>
          )}

          {step === 3 && (
            <Section title="Your boundaries" sub="There's no right answer, and we won't force any rules on you.">
              <div className="space-y-2.5" role="radiogroup" aria-label="Contact boundary">
                {boundaryOptions.map((b) => (
                  <OptionCard key={b.id} role="radio" title={b.title} detail={b.detail} selected={boundary === b.id} onClick={() => setBoundary(b.id)} />
                ))}
              </div>
              <Notice>If a relationship has felt unsafe or controlling, you deserve support. The National Domestic Violence Hotline is 1-800-799-7233 (US). See <Link href="/safety" className="underline">Safety</Link>.</Notice>
            </Section>
          )}

          {step === 4 && (
            <Section title="Your daily rhythm" sub="Both optional. You can always change them in Me.">
              <div className="space-y-2.5" role="radiogroup" aria-label="Session length">
                {lengths.map((l) => (
                  <OptionCard key={l.id} role="radio" title={l.title} detail={l.detail} selected={length === l.id} onClick={() => setLength(l.id)} />
                ))}
              </div>
              <Field id="reminder" label="Preferred reminder time (optional)" hint="A gentle nudge, never guilt. Leave blank for no reminders.">
                <input id="reminder" type="time" value={reminder} onChange={(e) => setReminder(e.target.value)} className={inputCls} />
              </Field>
            </Section>
          )}

          {step === 5 && (
            <Section title="Keep your progress safe" sub="An account lets you sign in on any device and recover your journey. We only need an email.">
              {me?.user && !me.user.isAnonymous ? (
                <Notice tone="safe">You&apos;re signed in as {me.user.email}.</Notice>
              ) : (
                <>
                {me?.modes.auth === "supabase" && (
                  <>
                    <GoogleButton next="/unlock" before={beforeGoogle} disabled={busy} />
                    <OrDivider />
                  </>
                )}
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void createAccount("signup");
                  }}
                >
                  <Field id="name" label="What should we call you? (optional)">
                    <input id="name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className={inputCls} />
                  </Field>
                  <Field id="email" label="Email">
                    <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
                  </Field>
                  <Field id="password" label="Password" hint="At least 8 characters.">
                    <input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
                  </Field>
                  {me?.modes.auth === "dev" && <Notice tone="warn">Development mode: accounts are stored locally and passwords aren&apos;t checked. Connect Supabase for real authentication.</Notice>}
                  {error && <p role="alert" className="text-[14px] text-danger">{error}</p>}
                  {info && <Notice tone="safe">{info} <Link href="/signin" className="underline">Sign in</Link></Notice>}
                  <Button type="submit" size="lg" block disabled={busy}>{busy ? "Creating…" : "Create account"}</Button>
                </form>
                </>
              )}
              <div className="space-y-2 text-center">
                {me?.user ? (
                  <Button variant="quiet" block onClick={() => { saveAnswers(); go(6); }}>Continue</Button>
                ) : (
                  <Button variant="quiet" block disabled={busy} onClick={() => void createAccount("anonymous")}>Continue without an account for now</Button>
                )}
                <p className="text-[12.5px] text-faint">Without an account, your progress lives on this device only. You can add an email later in Me.</p>
              </div>
            </Section>
          )}

          {step === 6 && (
            <div className="flex flex-1 flex-col">
              <Pip className="mt-4 size-36" />
              <h1 className="mt-3 font-display text-[2.9rem] leading-[0.95]">{name ? `Welcome, ${name}.` : "Welcome."} Let&apos;s start gently.</h1>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">Day 1 takes about eight minutes. You&apos;ll check in, name what you feel, and choose one thing you need today.</p>
              {info && <div className="mt-4"><Notice tone="safe">{info}</Notice></div>}
              <ul className="mt-6 space-y-3 text-[15px]">
                <li className="flex gap-3"><IconCheck size={20} className="shrink-0" /> Skip anything that doesn&apos;t feel right.</li>
                <li className="flex gap-3"><IconCheck size={20} className="shrink-0" /> Emergency Pause is always one tap away.</li>
                <li className="flex gap-3"><IconCheck size={20} className="shrink-0" /> Missing a day never resets anything.</li>
              </ul>
              <div className="mt-auto pt-8">
                <Button size="lg" block onClick={begin}>Begin Day 1</Button>
              </div>
            </div>
          )}

          {step > 0 && step < 5 && (
            <div className="mt-auto flex gap-3 pt-8">
              {step === 2 && <Button variant="secondary" onClick={() => go(3)}>Skip</Button>}
              <Button size="lg" block disabled={!canNext} onClick={() => go(step + 1)}>Continue</Button>
            </div>
          )}
        </m.div>
      </AnimatePresence>
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5 pt-2">
      <div>
        <h1 className="font-display text-[2.6rem] leading-[0.98]">{title}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">{sub}</p>
      </div>
      {children}
    </div>
  );
}
