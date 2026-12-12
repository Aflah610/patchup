"use client";

import clsx from "clsx";
import Link from "next/link";
import type { ComponentType } from "react";
import { useSession } from "@/components/layout/Providers";
import { CrisisCard } from "@/components/session/Crisis";
import { Eyebrow, Title } from "@/components/ui";
import { IconArrow, IconEnvelope, IconLeaf, IconLock, IconMoon, IconPause, IconPen, IconRefresh, IconSearch, IconShield, IconSparkle, IconStar, IconWave } from "@/components/ui/icons";
import { useAppState } from "@/lib/client/store";

type Tool = { id: string; href: string; title: string; body: string; Icon: ComponentType<{ size?: number }>; free?: boolean; tone: string };

const supportTools: Tool[] = [
  { id: "pause", href: "/pause", title: "Emergency Pause", body: "Two minutes of support when things feel like too much.", Icon: IconPause, free: true, tone: "rose" },
  { id: "wave", href: "/support/wave", title: "Ride the Wave", body: "Breathe through an urge without acting on it.", Icon: IconWave, free: true, tone: "lavender" },
  { id: "journal", href: "/support/journal", title: "Private journal", body: "Encrypted writing space with gentle prompts.", Icon: IconPen, free: true, tone: "champagne" },
  { id: "boundaries", href: "/support/boundaries", title: "Boundary tracker", body: "Your intentions, urges managed and contact, with no streak resets.", Icon: IconShield, free: true, tone: "sage" },
  { id: "setback", href: "/support/setback", title: "Setback recovery", body: "Reached out or checked their profile? Start here.", Icon: IconRefresh, free: true, tone: "rose" },
  { id: "detective", href: "/support/detective", title: "Thought Detective", body: "Investigate a thought that keeps returning.", Icon: IconSearch, tone: "lavender" },
  { id: "letters", href: "/support/letters", title: "Unsent Post Office", body: "Write, seal and keep letters that are never sent.", Icon: IconEnvelope, tone: "rose" },
  { id: "night", href: "/support/night", title: "Night Comfort", body: "A dim, quiet space for difficult evenings.", Icon: IconMoon, tone: "lavender" },
  { id: "social", href: "/support/social", title: "Social-media boundaries", body: "Mute, hide and protect your feed.", Icon: IconShield, tone: "sage" },
  { id: "garden", href: "/support/garden", title: "Little Garden", body: "Plant and bloom small real-world activities.", Icon: IconLeaf, tone: "sage" },
  { id: "universe", href: "/support/universe", title: "Your Universe", body: "Your constellation of people, passions and values.", Icon: IconStar, tone: "champagne" },
  { id: "room", href: "/support/room", title: "A Room of My Own", body: "Routines you're rebuilding.", Icon: IconSparkle, tone: "lavender" },
  { id: "control", href: "/support/control", title: "What Can I Control?", body: "Sort what's yours to influence.", Icon: IconSparkle, tone: "champagne" },
  { id: "fact-or-fear", href: "/support/fact-or-fear", title: "Fact or Fear?", body: "Separate thoughts from facts.", Icon: IconSearch, tone: "rose" },
  { id: "next-step", href: "/support/next-step", title: "Choose Your Next Step", body: "Practise tricky moments in advance.", Icon: IconArrow, tone: "lavender" },
  { id: "compassion", href: "/support/compassion", title: "My kind message", body: "The message you wrote to yourself.", Icon: IconPen, tone: "rose" },
];

export default function SupportPage() {
  const { me } = useSession();
  const pinned = useAppState((s) => (s.games.pinnedTools as string[]) ?? []);
  const pinnedTools = supportTools.filter((t) => pinned.includes(t.id));
  const free = supportTools.filter((t) => t.free && !pinned.includes(t.id));
  const more = supportTools.filter((t) => !t.free && !pinned.includes(t.id));

  const Row = ({ t }: { t: Tool }) => {
    const locked = !t.free && !me?.premium;
    return (
      <li>
        <Link href={t.href} className="card flex items-center gap-4 p-4 transition-colors hover:border-line-strong">
          <span className="grid size-11 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, var(--${t.tone}) 16%, transparent)`, color: `var(--${t.tone})` }}>
            <t.Icon size={21} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15.5px] font-semibold">{t.title}</span>
            <span className="block text-[13px] leading-snug text-muted">{t.body}</span>
          </span>
          {locked ? <IconLock size={17} /> : <IconArrow size={17} />}
        </Link>
      </li>
    );
  };

  return (
    <div className="space-y-7 pt-8">
      <div>
        <Eyebrow>Support</Eyebrow>
        <Title className="mt-1">Tools for hard moments</Title>
      </div>
      {pinnedTools.length > 0 && (
        <section>
          <h2 className="mb-3 text-[13px] font-bold uppercase tracking-[0.14em] text-faint">Your pinned tools</h2>
          <ul className="space-y-2.5">{pinnedTools.map((t) => <Row key={t.id} t={t} />)}</ul>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-[13px] font-bold uppercase tracking-[0.14em] text-faint">Always free</h2>
        <ul className="space-y-2.5">{free.map((t) => <Row key={t.id} t={t} />)}</ul>
      </section>
      <section>
        <h2 className={clsx("mb-3 text-[13px] font-bold uppercase tracking-[0.14em] text-faint")}>More tools</h2>
        <ul className="space-y-2.5">{more.map((t) => <Row key={t.id} t={t} />)}</ul>
      </section>
      <CrisisCard />
    </div>
  );
}
