import Link from "next/link";
import { brand } from "@/config/brand";
import { outline, stages } from "@/content/outline";
import { HeroArt, Logo } from "@/components/layout/Art";

const games = [
  { name: "Ride the Wave", body: "Follow an animated wave and your breath while a strong urge rises and falls." },
  { name: "Fact or Fear?", body: "Sort painful thoughts into observations, feelings, assumptions and predictions." },
  { name: "The Little Garden", body: "Grow flowers by doing small, meaningful things in real life. Nothing ever wilts." },
  { name: "Rebuild Your Universe", body: "Map friends, passions and values as a constellation that's yours." },
  { name: "A Room of My Own", body: "Decorate a calm room where each object is a routine you're rebuilding." },
  { name: "The Unsent Post Office", body: "Write what you can't send, seal it, and choose what to keep." },
  { name: "What Can I Control?", body: "Separate what's yours to influence from what you can set down." },
  { name: "Choose Your Next Step", body: "Explore realistic moments, like a late-night text, and the paths you could take." },
];

const faqs = [
  { q: "Is this therapy?", a: "No. Patchup is a self-help tool that draws on established approaches like CBT, ACT and behavioural activation. Our interactive versions haven't been clinically tested. If you're struggling a lot, a licensed professional can help in ways an app can't." },
  { q: "What do I get for free?", a: "The first three days of the journey, Emergency Pause, a basic boundary tracker, a private journal, setback support and crisis resources. Safety tools are never behind the paywall." },
  { q: "Is it a subscription?", a: `No. ${brand.product.name} is a one-time ${brand.product.priceLabel} purchase with no recurring charges and no auto-renewal.` },
  { q: "Who can see my journal?", a: "Only you. Journal entries, letters and reflections are encrypted before they're stored, and our team has no routine access to them. We don't put analytics or trackers on the journal. You can export or permanently delete everything." },
  { q: "Do I have to go no contact?", a: "No. You choose your own boundary, including limited contact for children, housing or work. Patchup never resets your progress if you reach out." },
];

export default function Landing() {
  return (
    <div className="relative z-10">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="size-8" />
          <span className="font-display text-xl">{brand.shortName}</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-semibold">
          <Link href="/signin" className="rounded-full px-4 py-2.5 text-muted hover:text-text">Sign in</Link>
          <Link href="/onboarding" className="rounded-full bg-accent px-4 py-2.5 text-accent-ink">Start free</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-14 pt-6 md:grid-cols-[1.1fr_1fr] md:pt-16">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-[12.5px] font-semibold text-muted">
            <span className="size-1.5 rounded-full bg-sage" /> A 30-day journey for the days after a breakup
          </p>
          <h1 className="font-display text-[2.9rem] leading-[1.02] md:text-[4.4rem]">
            Not every patch-up <em className="text-lavender">needs two people.</em>
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
            {brand.name} is a private, interactive self-help journey. It uses short psychology-informed exercises, gentle mini-games and real-world steps to help you steady yourself, manage the urge to reach out, and rebuild a life that feels like yours.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/onboarding" className="inline-flex min-h-14 items-center justify-center rounded-full bg-accent px-8 text-base font-semibold text-accent-ink shadow-[0_14px_40px_-14px_var(--accent)]">
              Begin Day 1, free
            </Link>
            <Link href="/pause" className="inline-flex min-h-14 items-center justify-center rounded-full border border-line px-8 text-base font-semibold text-text hover:bg-surface">
              I need help right now
            </Link>
          </div>
          <p className="mt-4 text-[13px] text-faint">First 3 days free · {brand.product.priceLabel} once for all 30 · No subscription</p>
        </div>
        <div className="card relative overflow-hidden p-4">
          <HeroArt className="w-full" />
          <p className="px-2 pb-2 text-center font-display text-lg italic text-muted">{brand.secondaryTagline}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14" aria-labelledby="journey-h">
        <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-faint">The journey</p>
        <h2 id="journey-h" className="mt-2 font-display text-4xl">Four weeks, at your own pace</h2>
        <p className="mt-3 max-w-2xl text-muted">Each day takes about 8 to 12 minutes and follows the same shape: a check-in, a short idea, an interactive exercise, one real-world step, and an optional reflection. On hard days, there&apos;s a one-minute version. Missing a day never resets anything.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((s) => (
            <div key={s.week} className="card p-6">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: `var(--${s.tone})` }}>Week {s.week}</p>
              <h3 className="mt-2 font-display text-2xl">{s.name}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{s.blurb}</p>
              <ul className="mt-4 space-y-1.5 text-[13px] text-faint">
                {outline.filter((d) => d.week === s.week).slice(0, 4).map((d) => (
                  <li key={d.day}>Day {d.day} · {d.title}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14" aria-labelledby="games-h">
        <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-faint">Interactive, not homework</p>
        <h2 id="games-h" className="mt-2 font-display text-4xl">Eight ways to practise feeling better</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((g) => (
            <div key={g.name} className="card p-5">
              <h3 className="font-display text-xl">{g.name}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{g.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-[13px] text-faint">These are our own interactive adaptations of established techniques, not clinically validated treatments.</p>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14" aria-labelledby="price-h">
        <div className="card grid gap-8 p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-faint">Simple pricing</p>
            <h2 id="price-h" className="mt-2 font-display text-4xl">Pay once. Keep it.</h2>
            <p className="mt-3 text-muted">Try the first three days and every safety tool for free. If it helps, unlock the full journey with one payment. There&apos;s no subscription, and nothing renews.</p>
          </div>
          <div className="rounded-3xl border border-line bg-surface-2 p-6">
            <p className="font-display text-5xl">{brand.product.priceLabel}<span className="ml-2 font-sans text-base text-muted">one time</span></p>
            <ul className="mt-5 space-y-2.5 text-[15px]">
              {["All 30 days and every mini-game", "Night Comfort and unsent letters", "Advanced journaling and personal growth tools", "Export or delete your data anytime"].map((f) => (
                <li key={f} className="flex gap-2.5"><span className="text-sage">✓</span>{f}</li>
              ))}
            </ul>
            <Link href="/onboarding" className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent font-semibold text-accent-ink">Start with 3 free days</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-14" aria-labelledby="faq-h">
        <h2 id="faq-h" className="font-display text-4xl">Questions</h2>
        <div className="mt-6 divide-y divide-[var(--line)]">
          {faqs.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[16px] font-semibold">
                {f.q}
                <span className="text-faint transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 pb-12 pt-6">
        <div className="rounded-3xl border border-rose/30 bg-rose/5 p-5 text-[14px] leading-relaxed">
          <strong>If you&apos;re in crisis or thinking about harming yourself</strong>, call or text <a className="font-semibold underline" href="tel:988">988</a> (Suicide &amp; Crisis Lifeline, US) or call <a className="font-semibold underline" href="tel:911">911</a> in an emergency. Patchup is not an emergency service. <Link className="underline" href="/safety">More support options</Link>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-[13px] text-faint">
          <p>© {new Date().getFullYear()} {brand.company}. {brand.name} is a self-help product and does not provide medical advice.</p>
          <nav className="flex gap-4">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/safety">Safety</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
