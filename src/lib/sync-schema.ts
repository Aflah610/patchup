import { z } from "zod";

const iso = z.string().max(40).refine((s) => !Number.isNaN(Date.parse(s)), "date");
const uuid = z.string().uuid();
const text = (max: number) => z.string().max(max);

export const GAME_KEYS = [
  "garden", "room", "universe", "toolkit", "compassion", "reflections", "pinnedTools", "urgeMaps",
  "thoughts", "digitalBoundaries", "socialReconnect", "defusion", "cardSorts", "nightNotes", "dayNeeds",
] as const;

export const syncOp = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("progress"),
    day: z.number().int().min(1).max(30),
    status: z.enum(["in_progress", "completed"]),
    step: z.number().int().min(0).max(10),
    oneMinute: z.boolean(),
    completedAt: iso.nullable(),
    updatedAt: iso,
  }),
  z.object({
    op: z.literal("mood"),
    id: uuid,
    mood: z.number().int().min(1).max(5),
    feelings: z.array(text(40)).max(12),
    context: z.enum(["checkin", "day", "pause", "night"]),
    day: z.number().int().min(1).max(30).nullable(),
    createdAt: iso,
  }),
  z.object({ op: z.literal("boundary.settings"), startDate: iso.nullable(), intention: text(500), mode: z.enum(["no_contact", "limited", "undecided"]) }),
  z.object({
    op: z.literal("boundary.event"),
    id: uuid,
    type: z.enum(["urge_managed", "contact", "checked_profile", "necessary_contact", "reflection"]),
    strategy: text(120).nullable(),
    note: text(2000).nullable(),
    createdAt: iso,
  }),
  z.object({ op: z.literal("boundary.event.delete"), id: uuid }),
  z.object({ op: z.literal("goal"), id: uuid, text: text(300), status: z.enum(["active", "done"]), createdAt: iso }),
  z.object({ op: z.literal("goal.delete"), id: uuid }),
  z.object({ op: z.literal("game"), game: z.enum(GAME_KEYS), state: z.unknown() }),
  z.object({ op: z.literal("session"), id: uuid, game: text(40), day: z.number().int().min(1).max(30).nullable(), completedAt: iso }),
  z.object({
    op: z.literal("prefs"),
    patch: z
      .object({
        name: text(40),
        reasons: z.array(text(80)).max(10),
        difficulties: z.array(text(80)).max(12),
        boundaryMode: z.enum(["no_contact", "limited", "undecided"]),
        sessionLength: z.enum(["one_minute", "short", "standard"]),
        reminderTime: z.string().regex(/^[0-2]\d:[0-5]\d$/).nullable(),
        onboarded: z.boolean(),
        ageConfirmedAt: iso,
        theme: z.enum(["dark", "light", "system"]),
        reducedMotion: z.enum(["system", "on"]),
        nightMode: z.boolean(),
      })
      .partial()
      .strict(),
  }),
]);

export type SyncOp = z.infer<typeof syncOp>;
export const syncBatch = z.object({ ops: z.array(syncOp).max(100) });
