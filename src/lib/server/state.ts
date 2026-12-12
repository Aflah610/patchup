import "server-only";
import { CONTENT_VERSION } from "@/content/outline";
import { brand } from "@/config/brand";
import type { SyncOp } from "@/lib/sync-schema";
import type { Repo } from "./repo/types";
import { userVault } from "./vault";

/** Apply a batch of client sync ops for one authenticated user. */
export async function applyOps(r: Repo, userId: string, ops: SyncOp[], premium: boolean) {
  const vault = await userVault(r, userId);
  const rejected: number[] = [];
  for (const [i, op] of ops.entries()) {
    switch (op.op) {
      case "progress":
        if (op.day > brand.freeDays && !premium) {
          rejected.push(i);
          break;
        }
        await r.upsertDayProgress(userId, {
          day: op.day, status: op.status, step: op.step, oneMinute: op.oneMinute, contentVersion: CONTENT_VERSION,
          startedAt: op.updatedAt, completedAt: op.completedAt, updatedAt: op.updatedAt,
        });
        break;
      case "mood":
        await r.addMood(userId, { id: op.id, mood: op.mood, feelings: op.feelings, context: op.context, day: op.day, createdAt: op.createdAt });
        break;
      case "boundary.settings":
        await r.mergePreferences(userId, {
          boundary: { startDate: op.startDate, intentionEnc: vault.seal("boundary-intention", op.intention), mode: op.mode },
        });
        break;
      case "boundary.event":
        await r.addBoundaryEvent(userId, {
          id: op.id, type: op.type, strategy: op.strategy, noteEnc: op.note ? vault.seal("boundary-note", op.note) : null, createdAt: op.createdAt,
        });
        break;
      case "boundary.event.delete":
        await r.deleteBoundaryEvent(userId, op.id);
        break;
      case "goal":
        await r.upsertGoal(userId, { id: op.id, textEnc: vault.seal("goal", op.text), status: op.status, createdAt: op.createdAt, updatedAt: new Date().toISOString() });
        break;
      case "goal.delete":
        await r.deleteGoal(userId, op.id);
        break;
      case "game": {
        const size = JSON.stringify(op.state ?? null).length;
        if (size > 48_000) {
          rejected.push(i);
          break;
        }
        await r.saveGameState(userId, { game: op.game, stateEnc: vault.sealJson(`game:${op.game}`, op.state ?? null), updatedAt: new Date().toISOString() });
        break;
      }
      case "session":
        await r.addGameSession(userId, { id: op.id, game: op.game, day: op.day, completedAt: op.completedAt });
        break;
      case "prefs": {
        const { name, ...rest } = op.patch;
        await r.mergePreferences(userId, { ...rest, ...(name !== undefined ? { nameEnc: vault.seal("name", name) } : {}) });
        break;
      }
    }
  }
  return { rejected };
}

/** Rebuild the client state from the database (used on sign-in / new device). */
export async function loadState(r: Repo, userId: string) {
  const [vault, prefsRow, progressRows, gameRows, moods, boundaryRows, goalRows, sessions] = await Promise.all([
    userVault(r, userId), r.getPreferences(userId), r.listDayProgress(userId), r.listGameStates(userId),
    r.listMoods(userId), r.listBoundaryEvents(userId), r.listGoals(userId), r.listGameSessions(userId),
  ]);
  const prefs = prefsRow?.data ?? {};
  const { nameEnc, boundary, ...settings } = prefs as Record<string, unknown> & {
    nameEnc?: string;
    boundary?: { startDate: string | null; intentionEnc?: string; mode: string };
  };
  const progress = Object.fromEntries(
    progressRows.map((p) => [p.day, { status: p.status, step: p.step, oneMinute: p.oneMinute, completedAt: p.completedAt, updatedAt: p.updatedAt }]),
  );
  const games: Record<string, unknown> = {};
  for (const g of gameRows) {
    try {
      games[g.game] = vault.openJson(`game:${g.game}`, g.stateEnc);
    } catch {
      /* unreadable (e.g. key rotated) — skip rather than fail the whole load */
    }
  }
  return {
    prefs: { ...settings, name: nameEnc ? vault.open("name", nameEnc) : undefined },
    progress,
    moods,
    boundary: {
      startDate: boundary?.startDate ?? null,
      mode: boundary?.mode ?? null,
      intention: boundary?.intentionEnc ? vault.open("boundary-intention", boundary.intentionEnc) : "",
      events: boundaryRows.map((e) => ({
        id: e.id, type: e.type, strategy: e.strategy, note: e.noteEnc ? vault.open("boundary-note", e.noteEnc) : null, createdAt: e.createdAt,
      })),
    },
    goals: goalRows.map((g) => ({ id: g.id, text: vault.open("goal", g.textEnc), status: g.status, createdAt: g.createdAt })),
    games,
    sessions,
  };
}
