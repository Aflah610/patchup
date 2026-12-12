"use client";

import type { Activity } from "@/content/types";
import { CompassionBuilder, Defusion, DigitalBoundary, FeelingsNeed, Milestone, SocialReconnect, ThoughtDetective, ToolkitBuilder, UrgeMap } from "./Activities";
import { CardSort } from "./CardSort";
import { Garden } from "./Garden";
import { NextStep } from "./NextStep";
import { PostOffice } from "./PostOffice";
import { RideTheWave } from "./RideTheWave";
import { Room } from "./Room";
import { Universe } from "./Universe";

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
