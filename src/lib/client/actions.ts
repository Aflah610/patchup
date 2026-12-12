"use client";

import type { BoundaryEvent, Progress } from "@/lib/journey";
import type { GAME_KEYS } from "@/lib/sync-schema";
import { getState, uid, update, type Goal, type Prefs } from "./store";

type GameKey = (typeof GAME_KEYS)[number];
const nowIso = () => new Date().toISOString();

export function setPrefs(patch: Prefs) {
  update((s) => ({ ...s, prefs: { ...s.prefs, ...patch } }), [{ op: "prefs", patch: patch as never }]);
}

export function setDayStep(day: number, step: number, oneMinute = false) {
  const cur = getState().progress[day];
  if (cur?.status === "completed") return;
  const p: Progress = { status: "in_progress", step, oneMinute, completedAt: null, updatedAt: nowIso() };
  update((s) => ({ ...s, progress: { ...s.progress, [day]: p } }), [{ op: "progress", day, ...p }]);
}

export function completeDay(day: number, oneMinute = false) {
  const cur = getState().progress[day];
  const p: Progress = {
    status: "completed",
    step: 6,
    oneMinute: cur?.status === "completed" ? cur.oneMinute : oneMinute,
    completedAt: cur?.completedAt ?? nowIso(),
    updatedAt: nowIso(),
  };
  update((s) => ({ ...s, progress: { ...s.progress, [day]: p } }), [{ op: "progress", day, ...p }]);
}

export function addMood(mood: number, feelings: string[], context: "checkin" | "day" | "pause" | "night", day: number | null = null) {
  const m = { id: uid(), mood, feelings, context, day, createdAt: nowIso() };
  update((s) => ({ ...s, moods: [...s.moods, m] }), [{ op: "mood", ...m }]);
}

export function getGame<T>(key: GameKey, fallback: T): T {
  return (getState().games[key] as T) ?? fallback;
}

export function saveGame<T>(key: GameKey, value: T) {
  update((s) => ({ ...s, games: { ...s.games, [key]: value } }), [{ op: "game", game: key, state: value }]);
}

export function logSession(game: string, day: number | null) {
  const ss = { id: uid(), game, day, completedAt: nowIso() };
  update((s) => ({ ...s, sessions: [...s.sessions, ss] }), [{ op: "session", ...ss }]);
}

export function setBoundarySettings(startDate: string | null, intention: string, mode: "no_contact" | "limited" | "undecided") {
  update((s) => ({ ...s, boundary: { ...s.boundary, startDate, intention, mode } }), [{ op: "boundary.settings", startDate, intention, mode }]);
}

export function addBoundaryEvent(type: BoundaryEvent["type"], strategy: string | null = null, note: string | null = null) {
  const e: BoundaryEvent = { id: uid(), type, strategy, note, createdAt: nowIso() };
  update((s) => ({ ...s, boundary: { ...s.boundary, events: [...s.boundary.events, e] } }), [{ op: "boundary.event", ...e }]);
}

export function removeBoundaryEvent(id: string) {
  update((s) => ({ ...s, boundary: { ...s.boundary, events: s.boundary.events.filter((e) => e.id !== id) } }), [{ op: "boundary.event.delete", id }]);
}

export function upsertGoal(g: Partial<Goal> & { text: string }) {
  const goal: Goal = { id: g.id ?? uid(), text: g.text, status: g.status ?? "active", createdAt: g.createdAt ?? nowIso() };
  update(
    (s) => ({ ...s, goals: s.goals.some((x) => x.id === goal.id) ? s.goals.map((x) => (x.id === goal.id ? goal : x)) : [...s.goals, goal] }),
    [{ op: "goal", ...goal }],
  );
}

export function deleteGoal(id: string) {
  update((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) }), [{ op: "goal.delete", id }]);
}

export function saveReflection(day: number, answers: string[]) {
  const all = getGame<Record<string, { answers: string[]; savedAt: string }>>("reflections", {});
  saveGame("reflections", { ...all, [day]: { answers, savedAt: nowIso() } });
}

/* ------------------------------ API helper ------------------------------ */

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? (init?.body ? "POST" : "GET"),
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "You seem to be offline. Your work is kept on this device.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok && res.status !== 402) throw new ApiError(res.status, data.error ?? "Something went wrong.");
  return data;
}
