import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MemoryRepo } from "@/lib/server/repo/memory";
import { applyOps, loadState } from "@/lib/server/state";
import { syncBatch } from "@/lib/sync-schema";

const now = new Date().toISOString();

describe("sync + state", () => {
  it("stores sensitive text encrypted and restores it on load (sign-out/sign-in)", async () => {
    const r = new MemoryRepo();
    const uid = randomUUID();
    await r.upsertProfile({ id: uid, email: "a@b.co" });
    const ops = syncBatch.parse({
      ops: [
        { op: "progress", day: 1, status: "completed", step: 6, oneMinute: false, completedAt: now, updatedAt: now },
        { op: "goal", id: randomUUID(), text: "Call my sister", status: "active", createdAt: now },
        { op: "game", game: "universe", state: { stars: [{ id: "s", label: "Hiking", x: 1, y: 1, cat: "interests" }], links: [] } },
        { op: "boundary.event", id: randomUUID(), type: "contact", strategy: null, note: "texted at 2am", createdAt: now },
        { op: "prefs", patch: { name: "Sam", onboarded: true } },
      ],
    }).ops;
    const res = await applyOps(r, uid, ops, false);
    expect(res.rejected).toEqual([]);

    const raw = JSON.stringify(await r.exportAll(uid));
    for (const secret of ["Call my sister", "Hiking", "texted at 2am", "Sam"]) expect(raw).not.toContain(secret);

    const state = await loadState(r, uid);
    expect(state.progress[1].status).toBe("completed");
    expect(state.goals[0].text).toBe("Call my sister");
    expect((state.games.universe as { stars: { label: string }[] }).stars[0].label).toBe("Hiking");
    expect(state.boundary.events[0].note).toBe("texted at 2am");
    expect(state.prefs.name).toBe("Sam");
  });

  it("rejects premium-day progress for free users (server-side gate)", async () => {
    const r = new MemoryRepo();
    const uid = randomUUID();
    const res = await applyOps(r, uid, [{ op: "progress", day: 5, status: "completed", step: 6, oneMinute: false, completedAt: now, updatedAt: now }], false);
    expect(res.rejected).toEqual([0]);
    expect(await r.listDayProgress(uid)).toEqual([]);
  });

  it("rejects malformed and oversized ops", () => {
    expect(syncBatch.safeParse({ ops: [{ op: "progress", day: 31, status: "completed", step: 1, oneMinute: false, completedAt: null, updatedAt: now }] }).success).toBe(false);
    expect(syncBatch.safeParse({ ops: [{ op: "prefs", patch: { role: "admin" } }] }).success).toBe(false);
    expect(syncBatch.safeParse({ ops: [{ op: "game", game: "../../etc", state: {} }] }).success).toBe(false);
  });

  it("users cannot read each other's data", async () => {
    const r = new MemoryRepo();
    const a = randomUUID();
    const b = randomUUID();
    await applyOps(r, a, [{ op: "goal", id: randomUUID(), text: "A's goal", status: "active", createdAt: now }], false);
    expect((await loadState(r, b)).goals).toEqual([]);
  });

  it("account deletion removes personal data and the encryption key", async () => {
    const r = new MemoryRepo();
    const a = randomUUID();
    await r.upsertProfile({ id: a, email: "x@y.z" });
    await applyOps(r, a, [{ op: "goal", id: randomUUID(), text: "goal", status: "active", createdAt: now }], false);
    expect(await r.getWrappedKey(a)).not.toBeNull();
    await r.deleteUser(a);
    expect(await r.getWrappedKey(a)).toBeNull();
    expect(await r.getProfile(a)).toBeNull();
    expect(await r.listGoals(a)).toEqual([]);
  });
});
