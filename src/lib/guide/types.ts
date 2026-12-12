import type { JourneyDay } from "@/content/types";
import type { DayAccess } from "@/lib/journey";

/**
 * The Guide is a chat-style companion. Today it is fully scripted (no AI, no API cost).
 * Any engine that implements GuideEngine can replace it, e.g. a server route that calls
 * a small language model with the same context. The UI only talks to this interface.
 */

export type GuideLink = { href: string; label: string };
export type GuideOption = { id: string; label: string };

/** One guide turn: a few short messages, optional links, and the replies the person can tap. */
export type GuideTurn = {
  messages: string[];
  links?: GuideLink[];
  options: GuideOption[];
};

/** What the guide may know about the person. Never includes journal or letter text. */
export type GuideContext = {
  name: string | null;
  currentDay: number;
  dayTitle: string;
  activityLabel: string;
  access: DayAccess;
  premium: boolean;
  completedCount: number;
  /** Loaded lazily, only when the person asks for today's lesson and has access. */
  loadDay: (n: number) => Promise<JourneyDay | null>;
};

export interface GuideEngine {
  start(ctx: GuideContext): Promise<GuideTurn>;
  /** `input` is an option id the person tapped, or free text they typed. */
  reply(ctx: GuideContext, input: { optionId?: string; text?: string }): Promise<GuideTurn>;
}
