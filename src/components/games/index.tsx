"use client";

import dynamic from "next/dynamic";
import type { Activity } from "@/content/types";
import { Spinner } from "@/components/ui";

// Each screen shows one activity, so every game is code-split and loads only when it is used.
const loading = () => <Spinner />;
const FeelingsNeed = dynamic(() => import("./Activities").then((m) => m.FeelingsNeed), { loading });
const UrgeMap = dynamic(() => import("./Activities").then((m) => m.UrgeMap), { loading });
export const ThoughtDetective = dynamic(() => import("./Activities").then((m) => m.ThoughtDetective), { loading });
export const DigitalBoundary = dynamic(() => import("./Activities").then((m) => m.DigitalBoundary), { loading });
const Milestone = dynamic(() => import("./Activities").then((m) => m.Milestone), { loading });
const CompassionBuilder = dynamic(() => import("./Activities").then((m) => m.CompassionBuilder), { loading });
const SocialReconnect = dynamic(() => import("./Activities").then((m) => m.SocialReconnect), { loading });
const Defusion = dynamic(() => import("./Activities").then((m) => m.Defusion), { loading });
const ToolkitBuilder = dynamic(() => import("./Activities").then((m) => m.ToolkitBuilder), { loading });
export const CardSort = dynamic(() => import("./CardSort").then((m) => m.CardSort), { loading });
export const Garden = dynamic(() => import("./Garden").then((m) => m.Garden), { loading });
export const GardenScene = dynamic(() => import("./Garden").then((m) => m.GardenScene), { loading });
export const NextStep = dynamic(() => import("./NextStep").then((m) => m.NextStep), { loading });
const PostOffice = dynamic(() => import("./PostOffice").then((m) => m.PostOffice), { loading });
export const RideTheWave = dynamic(() => import("./RideTheWave").then((m) => m.RideTheWave), { loading });
export const Room = dynamic(() => import("./Room").then((m) => m.Room), { loading });
export const Universe = dynamic(() => import("./Universe").then((m) => m.Universe), { loading });

export function ActivityRenderer({ activity, day, onComplete }: { activity: Activity; day: number | null; onComplete: () => void }) {
  const p = { day, onComplete };
  switch (activity.kind) {
    case "feelings-need": return <FeelingsNeed {...p} />;
    case "urge-map": return <UrgeMap {...p} />;
    case "ride-the-wave": return <RideTheWave {...p} triggers={activity.triggers} />;
    case "card-sort": return <CardSort {...p} deck={activity.deck} />;
    case "thought-detective": return <ThoughtDetective {...p} />;
    case "digital-boundary": return <DigitalBoundary {...p} />;
    case "garden": return <Garden {...p} mode={activity.mode} />;
    case "milestone": return <Milestone {...p} week={activity.week} withToolSelection={activity.withToolSelection} />;
    case "compassion-builder": return <CompassionBuilder {...p} />;
    case "next-step": return <NextStep {...p} set={activity.set} />;
    case "post-office": return <PostOffice {...p} mode={activity.mode === "future-self" ? "future" : "unsent"} />;
    case "universe": return <Universe {...p} mode={activity.mode} />;
    case "room": return <Room {...p} />;
    case "social-reconnect": return <SocialReconnect {...p} />;
    case "defusion": return <Defusion {...p} />;
    case "toolkit": return <ToolkitBuilder {...p} />;
  }
}
