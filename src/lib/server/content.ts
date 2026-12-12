import "server-only";
import { days, getDay } from "@/content/days";
import * as games from "@/content/games";
import { CONTENT_VERSION, outline } from "@/content/outline";
import type { JourneyDay } from "@/content/types";
import type { Repo } from "./repo/types";

type DayOverride = Partial<Pick<JourneyDay, "title" | "checkInPrompt" | "completion">> & {
  learn?: Partial<JourneyDay["learn"]>;
  realWorld?: Partial<JourneyDay["realWorld"]>;
  reflection?: Partial<JourneyDay["reflection"]>;
  activityIntro?: string;
};

/**
 * The base journey is versioned in code (CONTENT_VERSION). Admins can publish
 * a content version whose text overrides are layered on top, without a deploy.
 * Structural changes (new activities) still go through code review.
 */
export async function resolveDay(r: Repo, n: number): Promise<{ day: JourneyDay; version: string } | null> {
  const base = getDay(n);
  if (!base) return null;
  const published = await r.getPublishedContentVersion().catch(() => null);
  const ov = (published?.overrides?.[String(n)] ?? null) as DayOverride | null;
  if (!ov) return { day: base, version: CONTENT_VERSION };
  return {
    version: `${CONTENT_VERSION}+${published!.version}`,
    day: {
      ...base,
      title: ov.title ?? base.title,
      checkInPrompt: ov.checkInPrompt ?? base.checkInPrompt,
      completion: ov.completion ?? base.completion,
      learn: { ...base.learn, ...ov.learn },
      realWorld: { ...base.realWorld, ...ov.realWorld },
      reflection: { ...base.reflection, ...ov.reflection },
      activity: { ...base.activity, intro: ov.activityIntro ?? base.activity.intro },
    },
  };
}

export const toolContent = {
  "fact-or-fear": { premium: true, data: games.factOrFear },
  "what-can-i-control": { premium: true, data: games.whatCanIControl },
  "blame-sort": { premium: true, data: games.blameSort },
  "healthy-love": { premium: true, data: games.healthyLove },
  reminders: { premium: true, data: games.remindersSet },
  boundaries: { premium: true, data: games.boundariesSet },
  "coping-plan": { premium: true, data: games.copingPlanSet },
  setback: { premium: false, data: games.setbackSet }, // setback recovery stays free
  "wave-triggers": { premium: false, data: games.waveTriggers },
  compassion: { premium: true, data: games.compassionFragments },
} as const;

export type ToolId = keyof typeof toolContent;

export function allDays() {
  return days;
}
export { outline };
