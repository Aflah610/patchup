import Link from "next/link";
import { headers } from "next/headers";
import { buyerCountry, checkoutPlan } from "@/lib/server/payments/routing";
import { brand } from "@/config/brand";
import { HeroArt, Logo, Pip } from "@/components/layout/Art";
import { Patch, Quilt } from "@/components/layout/Quilt";
import { MoodFace } from "@/components/session/CheckIn";
import { MotionProvider } from "@/components/layout/MotionProvider";
import { IconCheck } from "@/components/ui/icons";

const games = [
  { name: "Ride the Wave", body: "A little boat, a big feeling, and your breath to carry you over it.", day: 27, look: "bg-[#21144f] text-[#fff6ec]" },
  { name: "Fact or Fear?", body: "Sort painful thoughts into what you know and what you're afraid of.", day: 4, look: "bg-[#ffcb2e]" },
  { name: "The Little Garden", body: "Plant one small thing you did in real life. Nothing here ever wilts.", day: 7, look: "bg-[#a5e3c1]" },
  { name: "The Unsent Post Office", body: "Write what you can't send, seal it, and choose what to keep.", day: 5, look: "bg-[#ff8468]" },
  { name: "Rebuild Your Universe", body: "Map your friends, passions and values as stars that are yours.", day: 15, look: "bg-[#cfc0ff]" },
  { name: "A Room of My Own", body: "Furnish a calm room. Each object is a routine you're rebuilding.", day: 17, look: "bg-[#ffb9d3]" },
  { name: "What Can I Control?", body: "Separate what's yours to change from what you can put down.", day: 11, look: "bg-[#a6daff]" },
  { name: "Choose Your Next Step", body: "Practise the hard moments, like a late-night text, before they come.", day: 12, look: "bg-[#ffcb2e]" },
];

const faqs = (price: string) => [
  { q: "Is this therapy?", a: "No. Patchup is a self-help tool that draws on established approaches like CBT, ACT and behavioural activation. Our interactive versions haven't been clinically tested. If you're struggling a lot, a licensed professional can help in ways an app can't." },
  { q: "Is anything free?", a: "No. One payment opens everything: all 30 days, Emergency Pause, every game and tool, and your private journal. If it isn't right for you, ask for a refund within 14 days." },
  { q: "Is it a subscription?", a: `No. ${brand.product.name} is a one-time ${price} purchase with no recurring charges and no auto-renewal.` },
  { q: "Who can see my journal?", a: "Only you. Journal entries, letters and reflections are encrypted before they're stored, and our team has no routine access to them. We don't put analytics or trackers on the journal. You can export or permanently delete everything." },
  { q: "Do I have to go no contact?", a: "No. You choose your own boundary, including limited contact for children, housing or work. Patchup never resets your progress if you reach out." },
];

export default async function Landing() {
  const price = checkoutPlan(buyerCountry(await headers())).price.label;
  const go = "inline-flex min-h-14 items-center rounded-md px-7 text-[17px] font-bold transition-transform active:scale-[0.97]";
  const h2 = "font-display text-[2.9rem] leading-[0.95] md:text-[4.2rem]";
  return (
    <div data-ground="pink" className="relative overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="size-9" />
          <span className="font-display text-[1.7rem] leading-none">{brand.shortName}</span>
        </Link>
        <nav className="flex items-center gap-5 text-[15px] font-bold">
          <Link href="/signin" className="underline-offset-4 hover:underline">Sign in</Link>
          <Link href="/onboarding" className="hidden min-h-11 items-center rounded-md bg-button px-5 text-button-ink sm:inline-flex">Get started</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 pt-5 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-12 md:px-8 md:pt-6">
        <div className="md:pb-16">
          <h1 className="rise font-display text-[3.9rem] leading-[0.88] md:text-[6.4rem]">Not every patch-up needs two people.</h1>
          <p className="rise-2 mt-5 max-w-[32rem] text-[18px] leading-[1.45]">
            A breakup tears a hole in your days. Patchup helps you mend it: one small step a day, for thirty days.
          </p>
          <div className="rise-3 mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/onboarding" className={`${go} bg-button text-button-ink`}>Begin Day 1</Link>
            <span className="text-[14.5px] font-semibold">{price} once. No subscription.</span>
          </div>
        </div>
        <HeroArt className="-mx-5 w-[calc(100%+2.5rem)] max-w-none md:mx-0 md:w-full md:self-end md:rounded-t-[2.5rem] md:bg-[#ff8468] md:pt-10" />
      </section>

      <section className="bg-[#14805e] text-white" aria-labelledby="quilt-h">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:items-center md:gap-16 md:px-8 md:py-24">
          <div>
            <h2 id="quilt-h" className={h2}>Every finished day sews on a patch.</h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed">Thirty days, thirty patches. Miss a day and nothing comes undone. By the end you have something whole that you made yourself.</p>
          </div>
          <MotionProvider><Quilt animate={false} done={Array.from({ length: 30 }, (_, i) => i + 1)} className="mx-auto w-full max-w-[26rem] rotate-2" /></MotionProvider>
        </div>
      </section>

      <section className="bg-[#ffcb2e]" aria-labelledby="day-h">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <h2 id="day-h" className={h2}>Ten minutes a day.</h2>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed">Every day has the same shape, so you always know what you&apos;re walking into. On the worst days there&apos;s a one-minute version.</p>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Check in", "Tap how you are. No streaks, no scores."],
              ["Read one idea", "How heartbreak works, in plain words."],
              ["Do something", "A small game or exercise, not homework."],
              ["Take one real step", "Something to try away from the screen."],
              ["Write, if you want", "A private reflection only you can read."],
            ].map(([t, d], i) => (
              <li key={t} className="flex items-center gap-4 rounded-lg bg-white p-4 lg:flex-col lg:items-start lg:p-5">
                <span className="w-14 shrink-0"><MoodFace v={i + 1} /></span>
                <span>
                  <span className="block font-display text-[1.45rem] leading-none">{t}</span>
                  <span className="mt-1.5 block text-[15px] leading-snug">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white" aria-labelledby="games-h">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
          <h2 id="games-h" className={`${h2} max-w-2xl`}>Eight small games for big feelings.</h2>
          <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {games.map((g) => (
              <div key={g.name} className={`flex flex-col gap-4 overflow-hidden rounded-[1.5rem] p-3 pb-5 ${g.look}`}>
                <Patch day={g.day} className="w-full rounded-[1rem]" />
                <div className="px-1">
                  <h3 className="font-display text-[1.4rem] leading-none">{g.name}</h3>
                  <p className="mt-2 text-[14.5px] leading-snug">{g.body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-xl text-[14px]">Our own interactive takes on established techniques like CBT and ACT. They haven&apos;t been clinically tested.</p>
        </div>
      </section>

      <section className="bg-[#21144f] text-[#fff6ec]" aria-labelledby="price-h">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2 md:items-center md:px-8 md:py-24">
          <div>
            <Pip mood="asleep" className="size-32 md:size-44" />
            <h2 id="price-h" className={`${h2} mt-5`}>Pay once. Keep it.</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed">Nothing renews, and you have 14 days to ask for a refund.</p>
          </div>
          <div className="rounded-[1.5rem] bg-[#ff8468] p-6 text-[#21123a] md:p-9">
            <p className="font-display text-[5rem] leading-none">{price}</p>
            <ul className="mt-5 space-y-2.5 text-[16.5px] font-semibold">
              {["All 30 days and every game", "Night Comfort and unsent letters", "Deeper journaling tools", "Export or delete your data any time"].map((f) => (
                <li key={f} className="flex gap-3"><IconCheck size={22} className="shrink-0" />{f}</li>
              ))}
            </ul>
            <Link href="/onboarding" className={`${go} mt-7 w-full justify-center bg-[#21123a] text-white`}>Start your 30 days</Link>
          </div>
        </div>
      </section>

      {/* FAQ: heading left, answers right. */}
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-[0.7fr_1.3fr] md:px-8 md:py-24" aria-labelledby="faq-h">
        <h2 id="faq-h" className={`${h2} md:sticky md:top-8 md:self-start`}>Fair questions</h2>
        <div className="border-t border-line-strong">
          {faqs(price).map((f) => (
            <details key={f.q} className="group border-b border-line-strong py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold">
                {f.q}
                <span aria-hidden className="font-display text-3xl transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-line-strong">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[13px] md:px-8">
          <p>© {new Date().getFullYear()} {brand.company}. {brand.name} is a self-help product and does not provide medical advice.</p>
          <nav className="flex flex-wrap gap-5">
            <Link href="/privacy" className="hover:text-text">Privacy</Link>
            <Link href="/terms" className="hover:text-text">Terms</Link>
            <Link href="/refunds" className="hover:text-text">Refunds</Link>
            <Link href="/contact" className="hover:text-text">Contact</Link>
            <Link href="/safety" className="hover:text-text">Safety</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
