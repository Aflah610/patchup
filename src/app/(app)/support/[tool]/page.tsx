"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { CardSortDeck, ScenarioSet } from "@/content/types";
import { CardSort, DigitalBoundary, Garden, GardenScene, NextStep, RideTheWave, Room, ThoughtDetective, Universe } from "@/components/games";
import type { GardenState } from "@/components/games/Garden";
import { PremiumGate } from "@/components/session/PremiumGate";
import { Button, ButtonLink, Chip, EmptyState, ErrorState, Notice, Spinner, Title, TopBar } from "@/components/ui";
import { api, saveGame } from "@/lib/client/actions";
import { useAppState } from "@/lib/client/store";

const loading = () => <Spinner />;
const Journal = dynamic(() => import("@/components/support/Journal").then((m) => m.Journal), { loading });
const BoundaryTracker = dynamic(() => import("@/components/support/Tools").then((m) => m.BoundaryTracker), { loading });
const Letters = dynamic(() => import("@/components/support/Tools").then((m) => m.Letters), { loading });
const NightComfort = dynamic(() => import("@/components/support/Tools").then((m) => m.NightComfort), { loading });
const SetbackRecovery = dynamic(() => import("@/components/support/Tools").then((m) => m.SetbackRecovery), { loading });

function Fetch<T>({ id, children }: { id: string; children: (d: T) => ReactNode }) {
  const [d, setD] = useState<T | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    api<{ locked: boolean; data?: T }>(`/api/tools/${id}`)
      .then((r) => (r.locked ? setLocked(true) : setD(r.data!)))
      .catch((e) => setErr(e.message));
  }, [id]);
  if (locked) return <PremiumGate feature="This tool"><span /></PremiumGate>;
  if (err) return <ErrorState message={err} />;
  if (!d) return <Spinner />;
  return <>{children(d)}</>;
}

function GardenManager() {
  const garden = useAppState((s) => (s.games.garden as GardenState) ?? { plants: [] });
  const [adding, setAdding] = useState(false);
  const growing = garden.plants.filter((p) => !p.bloomedAt);
  if (adding) return <Garden day={null} mode="plant" onComplete={() => setAdding(false)} />;
  return (
    <div className="space-y-5">
      <div className="card overflow-hidden"><GardenScene plants={garden.plants} /></div>
      <p className="text-[14px] text-muted">{garden.plants.filter((p) => p.bloomedAt).length} in bloom · {growing.length} growing. Nothing here ever wilts.</p>
      {growing.length > 0 && (
        <ul className="space-y-2">
          {growing.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-md bg-surface p-3">
              <span className="text-[15px]">{p.activity}{p.plannedFor && <span className="block text-[12px] text-faint">Planned for {new Date(p.plannedFor + "T12:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</span>}</span>
              <Button size="sm" variant="secondary" onClick={() => saveGame("garden", { plants: garden.plants.map((x) => (x.id === p.id ? { ...x, bloomedAt: new Date().toISOString() } : x)) })}>I did it</Button>
            </li>
          ))}
        </ul>
      )}
      <Button block onClick={() => setAdding(true)}>Plant something new</Button>
    </div>
  );
}

function NextStepPicker() {
  const [set, setSet] = useState("reminders");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[["reminders", "Reminders"], ["boundaries", "Boundaries"], ["coping-plan", "Memories"], ["setback", "Setbacks"]].map(([k, l]) => <Chip key={k} selected={set === k} onClick={() => setSet(k)}>{l}</Chip>)}
      </div>
      <Fetch<ScenarioSet> key={set} id={set}>{(d) => <NextStep set={d} day={null} onComplete={() => {}} />}</Fetch>
    </div>
  );
}

function Compassion() {
  const c = useAppState((s) => s.games.compassion as { text: string } | undefined);
  if (!c) return <EmptyState title="No message yet" body="On Day 10 you'll build a kind message to yourself. It will live here." action={<ButtonLink href="/journey" variant="secondary">Go to journey</ButtonLink>} />;
  return <div className="card p-6"><p className="font-display text-2xl leading-snug">{c.text}</p></div>;
}

const tools: Record<string, { title: string; free?: boolean; render: () => ReactNode }> = {
  wave: { title: "Ride the Wave", free: true, render: () => <Fetch<string[]> id="wave-triggers">{(t) => <RideTheWave day={null} triggers={t} compact onComplete={() => {}} />}</Fetch> },
  journal: { title: "Private journal", free: true, render: () => <Journal /> },
  boundaries: { title: "Boundary tracker", free: true, render: () => <BoundaryTracker /> },
  setback: { title: "Setback recovery", free: true, render: () => <SetbackRecovery /> },
  detective: { title: "Thought Detective", render: () => <ThoughtDetective day={null} onComplete={() => {}} /> },
  letters: { title: "Unsent Post Office", render: () => <Letters /> },
  night: { title: "Night Comfort", render: () => <NightComfort /> },
  social: { title: "Social-media boundaries", render: () => <DigitalBoundary day={null} onComplete={() => {}} /> },
  garden: { title: "Little Garden", render: () => <GardenManager /> },
  universe: { title: "Your Universe", render: () => <Universe day={null} mode="identity" onComplete={() => {}} /> },
  room: { title: "A Room of My Own", render: () => <Room day={null} onComplete={() => {}} /> },
  control: { title: "What Can I Control?", render: () => <Fetch<CardSortDeck> id="what-can-i-control">{(d) => <CardSort deck={d} day={null} onComplete={() => {}} />}</Fetch> },
  "fact-or-fear": { title: "Fact or Fear?", render: () => <Fetch<CardSortDeck> id="fact-or-fear">{(d) => <CardSort deck={d} day={null} onComplete={() => {}} />}</Fetch> },
  "next-step": { title: "Choose Your Next Step", render: () => <NextStepPicker /> },
  compassion: { title: "My kind message", render: () => <Compassion /> },
};

export default function ToolPage() {
  const { tool } = useParams<{ tool: string }>();
  const router = useRouter();
  const t = tools[tool];
  if (!t) return <div className="pt-10"><ErrorState message="We couldn't find that tool." onRetry={() => router.push("/support")} /></div>;
  if (tool === "night") return <PremiumGate feature="Night Comfort">{t.render()}</PremiumGate>;
  return (
    <div className="pt-2">
      <TopBar back="/support" />
      <Title className="mb-5 mt-1">{t.title}</Title>
      {t.free ? t.render() : <PremiumGate feature={t.title}>{t.render()}</PremiumGate>}
      {tool === "wave" && <div className="mt-5"><Notice>This exercise may not make an urge disappear, and it doesn&apos;t have to. It helps you choose what to do next. <Link href="/pause" className="underline">Emergency Pause</Link></Notice></div>}
    </div>
  );
}
