import Link from "next/link";
import { brand } from "@/config/brand";
import { outline, stages } from "@/content/outline";
import { HeroArt, Logo, Sprig } from "@/components/layout/Art";

const games = [
  { name: "Ride the Wave", body: "Follow an animated wave and your breath while a strong urge rises and falls." },
  { name: "Fact or Fear?", body: "Sort painful thoughts into observations, feelings, assumptions and predictions." },
  { name: "The Little Garden", body: "Plant one small thing you did in real life. Nothing here ever wilts." },
  { name: "Rebuild Your Universe", body: "Map friends, passions and values as a constellation that's yours." },
  { name: "A Room of My Own", body: "Decorate a calm room where each object is a routine you're rebuilding." },
  { name: "The Unsent Post Office", body: "Write what you can't send, seal it, and choose what to keep." },
  { name: "What Can I Control?", body: "Separate what's yours to influence from what you can set down." },
  { name: "Choose Your Next Step", body: "Explore realistic moments, like a late-night text, and the paths you could take." },
];

const faqs = [
  { q: "Is this therapy?", a: "No. Patchup is a self-help tool that draws on established approaches like CBT, ACT and behavioural activation. Our interactive versions haven't been clinically tested. If you're struggling a lot, a licensed professional can help in ways an app can't." },
  { q: "What do I get for free?", a: "The first three days of the journey, Emergency Pause, a basic boundary tracker, a private journal and setback support. The tools for hard moments are never behind the paywall." },
  { q: "Is it a subscription?", a: `No. ${brand.product.name} is a one-time ${brand.product.priceLabel} purchase with no recurring charges and no auto-renewal.` },
  { q: "Who can see my journal?", a: "Only you. Journal entries, letters and reflections are encrypted before they're stored, and our team has no routine access to them. We don't put analytics or trackers on the journal. You can export or permanently delete everything." },
  { q: "Do I have to go no contact?", a: "No. You choose your own boundary, including limited contact for children, housing or work. Patchup never resets your progress if you reach out." },
];

export default function Landing() {
  const tilt = ["tilt-l", "tilt-r", "", "tilt-r", "tilt-l", "", "tilt-r", "tilt-l"];
  return (
    <div className="relative z-10">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="size-8" />
          <span className="font-display text-[1.35rem]">{brand.shortName}</span>
        </Link>
        <nav className="flex items-center gap-5 text-[14px] font-semibold">
          <Link href="/signin" className="text-muted underline-offset-4 hover:text-text hover:underline">Sign in</Link>
          <Link href="/onboarding" className="rounded-[8px] border border-forest bg-accent px-4 py-2.5 text-accent-ink shadow-[0_3px_0_0_var(--marigold)]">Start free</Link>
        </nav>
      </header>

      {/* Hero: text set on paper, illustration on a forest panel that bleeds off the right edge. */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 md:grid-cols-[1.25fr_1fr] md:items-end md:px-8 md:pt-16">
        <div>
          <p className="rise text-[11.5px] font-bold uppercase tracking-[0.22em] text-sage">For the weeks after a breakup</p>
          <h1 className="rise-2 mt-5 font-display text-[3.1rem] leading-[0.98] md:text-[5.4rem]">
            Not every patch-up needs <em className="text-rose">two people.</em>
          </h1>
          <p className="rise-3 mt-6 max-w-[34rem] text-[17px] leading-[1.65] text-muted">
            Thirty short days of exercises, small games and one real-world step at a time. For the nights you want to text them, the mornings that feel heavy, and the slow work of liking your own life again.
          </p>
          <div className="rise-3 mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/onboarding" className="inline-flex min-h-14 items-center rounded-[8px] border border-forest bg-marigold px-7 text-[16px] font-bold text-marigold-ink shadow-[0_3px_0_0_var(--forest)] transition-transform active:translate-y-[2px] active:shadow-none">
              Begin Day 1, free
            </Link>
            <Link href="/pause" className="text-[15px] font-semibold text-rose underline decoration-1 underline-offset-[6px]">
              I need a moment right now
            </Link>
          </div>
          <p className="mt-6 text-[13px] text-faint">First 3 days free. {brand.product.priceLabel} once for all 30. No subscription.</p>
        </div>
        <div className="relative -mr-5 md:-mr-[max(2rem,calc((100vw-72rem)/2+2rem))]">
          <div className="bg-forest px-6 pb-4 pt-8 md:pl-10">
            <HeroArt className="mx-auto w-full max-w-[22rem]" />
            <p className="pb-3 text-right font-serif text-[1.6rem] text-[#f3eee2]">{brand.secondaryTagline}</p>
          </div>
        </div>
      </section>

      {/* How a day works: numbered editorial list, no cards. */}
      <section className="border-y border-line-strong bg-surface" aria-labelledby="day-h">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[0.8fr_1.2fr] md:px-8 md:py-24">
          <div>
            <h2 id="day-h" className="font-display text-[2.5rem] leading-[1.02] md:text-[3.2rem]">Ten minutes,<br /><em className="text-moss">most days.</em></h2>
            <p className="mt-5 max-w-sm text-[15.5px] leading-relaxed text-muted">Every day has the same shape, so you always know what you&apos;re walking into. On hard days there&apos;s a one-minute version. Missing a day resets nothing.</p>
          </div>
          <ol className="grid gap-x-10 sm:grid-cols-2">
            {[
              ["Check in", "Tap how you are. No streaks, no scores."],
              ["A short idea", "One thing about how heartbreak works, in plain words."],
              ["Do something", "A small game or exercise, not homework."],
              ["One real step", "Something to try away from the screen today."],
              ["Write, if you want", "A private reflection only you can read."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-5 border-t border-line py-5">
                <span className="font-display text-[2rem] leading-none text-champagne">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block text-[16px] font-bold">{t}</span>
                  <span className="mt-1 block text-[14.5px] leading-relaxed text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* The four weeks as a timeline. */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24" aria-labelledby="journey-h">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="journey-h" className="font-display text-[2.5rem] leading-[1.02] md:text-[3.2rem]">Four weeks</h2>
          <Sprig className="h-8 w-28" />
        </div>
        <ol className="mt-10 grid border-t-2 border-forest md:grid-cols-4">
          {stages.map((s, i) => (
            <li key={s.week} className={i > 0 ? "border-t border-line pt-6 md:border-l md:border-t-0 md:pl-6" : "pt-6 md:pr-6"}>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.2em]" style={{ color: `var(--${s.tone})` }}>Week {s.week}</p>
              <h3 className="mt-3 font-display text-[1.55rem] leading-tight">{s.name}</h3>
              <p className="mt-2 pb-6 text-[14.5px] leading-relaxed text-muted">{s.blurb}</p>
              <ul className="space-y-1 pb-8 text-[13px] text-faint">
                {outline.filter((d) => d.week === s.week).slice(0, 4).map((d) => (
                  <li key={d.day}><span className="tabular-nums">{String(d.day).padStart(2, "0")}</span> &nbsp;{d.title}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* Games: a noticeboard of pinned notes. */}
      <section className="board border-y border-line-strong" aria-labelledby="games-h">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <h2 id="games-h" className="max-w-xl font-display text-[2.5rem] leading-[1.02] text-forest md:text-[3.2rem]">Eight small games for <em>big feelings</em></h2>
          <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {games.map((g, i) => (
              <div key={g.name} className={`pinned ${tilt[i]} ${i % 3 === 1 ? "lg:mt-8" : ""} p-5 pt-6`}>
                <h3 className="font-display text-[1.3rem] leading-tight">{g.name}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{g.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 max-w-xl text-[13px] text-forest/80">Our own interactive takes on established techniques like CBT and ACT. They haven&apos;t been clinically tested.</p>
        </div>
      </section>

      {/* Price: a dark band, one number. */}
      <section className="bg-forest text-[#f3eee2]" aria-labelledby="price-h">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1fr_1fr] md:px-8 md:py-24">
          <div>
            <h2 id="price-h" className="font-display text-[2.5rem] leading-[1.02] md:text-[3.2rem]">Pay once.<br /><em className="text-marigold">Keep it.</em></h2>
            <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-[#cbc8b6]">Try three days and every tool for hard moments for free. If it helps, unlock the rest with one payment. Nothing renews.</p>
          </div>
          <div className="md:border-l md:border-[#f3eee2]/20 md:pl-10">
            <p className="font-display text-[4.5rem] leading-none">{brand.product.priceLabel}</p>
            <p className="mt-2 text-[13px] uppercase tracking-[0.2em] text-[#cbc8b6]">One time</p>
            <ul className="mt-7 divide-y divide-[#f3eee2]/15 border-y border-[#f3eee2]/15 text-[15px]">
              {["All 30 days and every game", "Night Comfort and unsent letters", "Deeper journaling tools", "Export or delete your data any time"].map((f) => (
                <li key={f} className="py-3">{f}</li>
              ))}
            </ul>
            <Link href="/onboarding" className="mt-8 inline-flex min-h-14 items-center rounded-[8px] border border-[#0b0f07] bg-marigold px-7 font-bold text-marigold-ink shadow-[0_3px_0_0_#0b0f07]">Start with 3 free days</Link>
          </div>
        </div>
      </section>

      {/* FAQ: heading left, answers right. */}
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-[0.7fr_1.3fr] md:px-8 md:py-24" aria-labelledby="faq-h">
        <h2 id="faq-h" className="font-display text-[2.5rem] leading-[1.02] md:sticky md:top-8 md:self-start md:text-[3.2rem]">Fair questions</h2>
        <div className="border-t border-line-strong">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-line-strong py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold">
                {f.q}
                <span aria-hidden className="font-display text-2xl text-rose transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-line-strong">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[13px] text-faint md:px-8">
          <p>© {new Date().getFullYear()} {brand.company}. {brand.name} is a self-help product and does not provide medical advice.</p>
          <nav className="flex gap-5">
            <Link href="/privacy" className="hover:text-text">Privacy</Link>
            <Link href="/terms" className="hover:text-text">Terms</Link>
            <Link href="/safety" className="hover:text-text">Safety</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
