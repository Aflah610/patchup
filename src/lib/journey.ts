/** Pure journey/progress logic shared by client and tests. */

import { brand } from "@/config/brand";

export type DayStatus = "in_progress" | "completed";
export type Progress = { status: DayStatus; step: number; oneMinute: boolean; completedAt: string | null; updatedAt: string };
export type ProgressMap = Record<number, Progress>;

export function completedDays(p: ProgressMap): number[] {
  return Object.entries(p)
    .filter(([, v]) => v.status === "completed")
    .map(([k]) => Number(k))
    .sort((a, b) => a - b);
}

/** The day to show on Today: an unfinished started day, else the first not-yet-completed day. */
export function currentDay(p: ProgressMap): number {
  const inProgress = Object.entries(p)
    .filter(([, v]) => v.status === "in_progress")
    .map(([k]) => Number(k))
    .sort((a, b) => a - b);
  if (inProgress.length) return inProgress[0];
  for (let d = 1; d <= brand.totalDays; d++) if (p[d]?.status !== "completed") return d;
  return brand.totalDays;
}

export type DayAccess = "open" | "completed" | "upcoming" | "premium";

/**
 * Self-paced: a day opens once the previous day is completed. Missing calendar
 * days never locks or resets anything. Premium days need an entitlement
 * (enforced again on the server).
 */
export function dayAccess(day: number, p: ProgressMap, premium: boolean): DayAccess {
  if (p[day]?.status === "completed") return day > brand.freeDays && !premium ? "premium" : "completed";
  const reachable = day === 1 || p[day - 1]?.status === "completed" || !!p[day];
  if (!reachable) return "upcoming";
  if (day > brand.freeDays && !premium) return "premium";
  return "open";
}

export function journeyComplete(p: ProgressMap) {
  return completedDays(p).length >= brand.totalDays;
}

/** Merge two progress maps: completion always wins; otherwise latest update wins. */
export function mergeProgress(a: ProgressMap, b: ProgressMap): ProgressMap {
  const out: ProgressMap = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const d = Number(k);
    const cur = out[d];
    if (!cur) out[d] = v;
    else if (cur.status === "completed" && v.status !== "completed") continue;
    else if (v.status === "completed" && cur.status !== "completed") out[d] = v;
    else if (v.updatedAt > cur.updatedAt) out[d] = v;
  }
  return out;
}

/* --------------------------- Boundary tracker --------------------------- */

export type BoundaryEvent = {
  id: string;
  type: "urge_managed" | "contact" | "checked_profile" | "necessary_contact" | "reflection";
  strategy: string | null;
  note: string | null;
  createdAt: string;
};

export function daysSince(startIso: string | null, now = new Date()): number | null {
  if (!startIso) return null;
  const start = new Date(startIso);
  const ms = now.getTime() - new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

/**
 * Summary that never "resets": contact events are counted and reflected on,
 * but the overall time since the user's chosen start date continues.
 */
export function boundarySummary(startIso: string | null, events: BoundaryEvent[], now = new Date()) {
  const urgesManaged = events.filter((e) => e.type === "urge_managed").length;
  const contacts = events.filter((e) => e.type === "contact").length;
  const checks = events.filter((e) => e.type === "checked_profile").length;
  const necessary = events.filter((e) => e.type === "necessary_contact").length;
  const strategies: Record<string, number> = {};
  for (const e of events) if (e.strategy && e.type === "urge_managed") strategies[e.strategy] = (strategies[e.strategy] ?? 0) + 1;
  const lastContact = events.filter((e) => e.type === "contact").map((e) => e.createdAt).sort().at(-1) ?? null;
  return {
    totalDays: daysSince(startIso, now),
    daysSinceLastContact: lastContact ? daysSince(lastContact, now) : daysSince(startIso, now),
    urgesManaged,
    contacts,
    checks,
    necessary,
    topStrategies: Object.entries(strategies).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => s),
  };
}

/* ------------------------------ Insights ------------------------------- */

export type Mood = { id: string; mood: number; feelings: string[]; context: string; day: number | null; createdAt: string };

/** Descriptive, non-diagnostic insights only. No scores, no "healing %". */
export function moodInsights(moods: Mood[], sessions: { game: string }[]) {
  const feelingCounts: Record<string, number> = {};
  for (const m of moods) for (const f of m.feelings) feelingCounts[f] = (feelingCounts[f] ?? 0) + 1;
  const gameCounts: Record<string, number> = {};
  for (const s of sessions) gameCounts[s.game] = (gameCounts[s.game] ?? 0) + 1;
  const byWeek = new Map<string, number[]>();
  for (const m of moods) {
    const d = new Date(m.createdAt);
    const monday = new Date(d);
    monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const key = monday.toISOString().slice(0, 10);
    byWeek.set(key, [...(byWeek.get(key) ?? []), m.mood]);
  }
  const weekly = [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, vals]) => ({ week, average: vals.reduce((s, v) => s + v, 0) / vals.length, count: vals.length }));
  return {
    checkIns: moods.length,
    commonFeelings: Object.entries(feelingCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, n]) => ({ feeling: f, count: n })),
    favouriteTools: Object.entries(gameCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g, n]) => ({ game: g, count: n })),
    weekly,
  };
}
