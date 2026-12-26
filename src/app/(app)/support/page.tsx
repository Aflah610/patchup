"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { cloth } from "@/components/layout/cloth";
import { useSession } from "@/components/layout/Providers";
import { Title } from "@/components/ui";
import { IconArrow, IconEnvelope, IconLeaf, IconLock, IconMoon, IconPause, IconPen, IconRefresh, IconSearch, IconShield, IconSparkle, IconStar, IconWave } from "@/components/ui/icons";
import { useAppState } from "@/lib/client/store";

type Tool = { id: string; href: string; title: string; body: string; Icon: ComponentType<{ size?: number }>; free?: boolean; tone: string };

/** Tile cloth and thread per tone. */
const tiles: Record<string, [string, string]> = {
  rose: [cloth.tomato, cloth.ink],
  lavender: ["#21144f", cloth.milk],
  sage: [cloth.green, "#ffffff"],
  champagne: [cloth.yellow, cloth.ink],
};

const supportTools: Tool[] = [
  { id: "guide", href: "/guide", title: "Talk it through", body: "A scripted guide for today's lesson, urges and hard moments.", Icon: IconSparkle, free: true, tone: "champagne" },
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

  const Tile = ({ t }: { t: Tool }) => {
    const locked = !t.free && !me?.premium;
    const look = tiles[t.tone] ?? tiles.rose;
    return (
      <li>
        <Link href={t.href} className="flex h-full min-h-[10.5rem] flex-col justify-between gap-4 rounded-[1.5rem] p-4 transition-transform active:scale-[0.97]" style={{ background: look[0], color: look[1] }}>
          <span className="flex items-start justify-between"><t.Icon size={34} />{locked && <IconLock size={18} />}</span>
          <span>
            <span className="block font-display text-[1.4rem] leading-none">{t.title}</span>
            <span className="mt-1.5 block text-[14px] leading-snug">{t.body}</span>
          </span>
        </Link>
      </li>
    );
  };
  const group = (title: string, list: Tool[]) => (
    <section>
      <h2 className="mb-3 text-[16px] font-bold">{title}</h2>
      <ul className="grid grid-cols-2 gap-3">{list.map((t) => <Tile key={t.id} t={t} />)}</ul>
    </section>
  );

  return (
    <div className="space-y-8 pt-9">
      <Title>Tools for hard moments</Title>
      {pinnedTools.length > 0 && group("Your pinned tools", pinnedTools)}
      {group("When it hurts right now", free)}
      {group("When you have a little time", more)}
    </div>
  );
}
