"use client";

import { useRef, useSyncExternalStore } from "react";
import { mergeProgress, type BoundaryEvent, type Mood, type ProgressMap } from "@/lib/journey";
import type { SyncOp } from "@/lib/sync-schema";

/**
 * Local-first app state. Every change is applied locally at once (so the UI
 * works offline and survives refreshes) and queued as a typed sync op that is
 * sent to /api/sync, where it is validated, encrypted where needed, and stored.
 */

export type Prefs = {
  name?: string;
  reasons?: string[];
  difficulties?: string[];
  boundaryMode?: "no_contact" | "limited" | "undecided";
  sessionLength?: "one_minute" | "short" | "standard";
  reminderTime?: string | null;
  onboarded?: boolean;
  theme?: "dark" | "light" | "system";
  reducedMotion?: "system" | "on";
  nightMode?: boolean;
};

export type Goal = { id: string; text: string; status: "active" | "done"; createdAt: string };
export type GameSession = { id: string; game: string; day: number | null; completedAt: string };

export type AppState = {
  v: 1;
  userId: string | null;
  prefs: Prefs;
  progress: ProgressMap;
  moods: Mood[];
  boundary: { startDate: string | null; mode: Prefs["boundaryMode"] | null; intention: string; events: BoundaryEvent[] };
  goals: Goal[];
  games: Record<string, unknown>;
  sessions: GameSession[];
};

const KEY = "patchup.state.v1";
const OUTBOX = "patchup.outbox.v1";

export const emptyState = (): AppState => ({
  v: 1,
  userId: null,
  prefs: {},
  progress: {},
  moods: [],
  boundary: { startDate: null, mode: null, intention: "", events: [] },
  goals: [],
  games: {},
  sessions: [],
});

let state: AppState = emptyState();
let outbox: SyncOp[] = [];
let loaded = false;
const listeners = new Set<() => void>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let syncStatus: "idle" | "syncing" | "offline" | "error" = "idle";

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...emptyState(), ...(JSON.parse(raw) as AppState) };
    const ob = localStorage.getItem(OUTBOX);
    if (ob) outbox = JSON.parse(ob) as SyncOp[];
  } catch {
    state = emptyState();
  }
  window.addEventListener("online", () => scheduleFlush(0));
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(OUTBOX, JSON.stringify(outbox));
  } catch {
    /* storage full or blocked: state still lives in memory for this session */
  }
}

function emit() {
  for (const l of listeners) l();
}

export function getState() {
  load();
  return state;
}

export function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

const serverSnapshot = emptyState();
/** Selector hook. Results are cached per state snapshot so selectors may return new objects safely. */
export function useAppState<T>(select: (s: AppState) => T): T {
  const cache = useRef<{ src: AppState; val: T } | null>(null);
  const read = (src: AppState) => {
    if (cache.current && cache.current.src === src) return cache.current.val;
    const val = select(src);
    cache.current = { src, val };
    return val;
  };
  return useSyncExternalStore(subscribe, () => read(getState()), () => read(serverSnapshot));
}

export function getSyncStatus() {
  return syncStatus;
}

/** Apply a local change and queue the corresponding server ops. */
export function update(mutate: (s: AppState) => AppState, ops: SyncOp[] = []) {
  load();
  state = mutate(state);
  // Collapse redundant ops (latest game/progress/prefs wins) to keep the queue small.
  for (const op of ops) {
    if (op.op === "game") outbox = outbox.filter((o) => !(o.op === "game" && o.game === op.game));
    if (op.op === "progress") outbox = outbox.filter((o) => !(o.op === "progress" && o.day === op.day && op.status === o.status));
    outbox.push(op);
  }
  save();
  emit();
  if (ops.length) scheduleFlush();
}

function scheduleFlush(ms = 800) {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => void flush(), ms);
}

export async function flush(): Promise<boolean> {
  if (!outbox.length || !state.userId) return true;
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    syncStatus = "offline";
    emit();
    return false;
  }
  const batch = outbox.slice(0, 100);
  syncStatus = "syncing";
  try {
    const res = await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: batch }) });
    if (!res.ok) throw new Error(String(res.status));
    outbox = outbox.slice(batch.length);
    save();
    syncStatus = "idle";
    emit();
    if (outbox.length) scheduleFlush(0);
    return true;
  } catch {
    syncStatus = "error";
    emit();
    scheduleFlush(10_000);
    return false;
  }
}

type ServerState = Omit<AppState, "v" | "userId" | "boundary"> & { boundary: AppState["boundary"] };

/** Bind local state to the signed-in user and merge with what the server holds. */
export async function hydrateForUser(userId: string) {
  load();
  if (state.userId && state.userId !== userId) {
    // Different account on this device: never mix data between users.
    state = emptyState();
    outbox = [];
  }
  const wasUnbound = !state.userId;
  state = { ...state, userId };
  save();
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return;
    const server = (await res.json()) as ServerState;
    const byId = <T extends { id: string }>(a: T[], b: T[]) => {
      const m = new Map<string, T>();
      for (const x of [...b, ...a]) m.set(x.id, x);
      return [...m.values()];
    };
    const pendingGames = new Set(outbox.filter((o) => o.op === "game").map((o) => (o as { game: string }).game));
    const games = { ...server.games };
    for (const [k, v] of Object.entries(state.games)) if (pendingGames.has(k) || !(k in games)) games[k] = v;
    state = {
      ...state,
      prefs: { ...server.prefs, ...stripUndefined(state.prefs) },
      progress: mergeProgress(server.progress ?? {}, state.progress),
      moods: byId(state.moods, server.moods ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      boundary: {
        startDate: state.boundary.startDate ?? server.boundary?.startDate ?? null,
        mode: state.boundary.mode ?? server.boundary?.mode ?? null,
        intention: state.boundary.intention || server.boundary?.intention || "",
        events: byId(state.boundary.events, server.boundary?.events ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      },
      goals: byId(state.goals, server.goals ?? []),
      games,
      sessions: byId(state.sessions, server.sessions ?? []),
    };
    save();
    emit();
    if (wasUnbound) pushEverything();
    void flush();
  } catch {
    /* offline: keep local */
  }
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** After first binding (e.g. onboarding before account), push local data up. */
function pushEverything() {
  const ops: SyncOp[] = [];
  const s = state;
  const { name, ...rest } = s.prefs;
  ops.push({ op: "prefs", patch: { ...stripUndefined(rest), ...(name ? { name } : {}) } as never });
  for (const [d, p] of Object.entries(s.progress)) ops.push({ op: "progress", day: Number(d), ...p });
  for (const m of s.moods) ops.push({ op: "mood", ...m, context: m.context as "checkin" });
  for (const g of s.goals) ops.push({ op: "goal", ...g });
  for (const [game, st] of Object.entries(s.games)) ops.push({ op: "game", game: game as never, state: st });
  for (const ss of s.sessions) ops.push({ op: "session", ...ss });
  if (s.boundary.mode) ops.push({ op: "boundary.settings", startDate: s.boundary.startDate, intention: s.boundary.intention, mode: s.boundary.mode });
  for (const e of s.boundary.events) ops.push({ op: "boundary.event", ...e });
  outbox.push(...ops);
  save();
}

/** Clear everything on this device (sign-out / deletion). */
export function resetLocal() {
  state = emptyState();
  outbox = [];
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OUTBOX);
    localStorage.removeItem("patchup.drafts.v1");
  } catch {}
  emit();
}

export function pendingOps() {
  return outbox.length;
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));
