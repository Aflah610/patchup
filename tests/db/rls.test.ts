/**
 * Runs the real migration against a real Postgres and checks:
 *  1. Row Level Security isolates users (as the `authenticated` role).
 *  2. Secrets, payment internals and audit logs are unreachable from clients.
 *  3. PgRepo satisfies the same behaviour as MemoryRepo (payments, idempotency, deletion).
 *
 * Requires TEST_DATABASE_URL pointing at a disposable database.
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PgRepo } from "@/lib/server/repo/pg";
import { applyOps, loadState } from "@/lib/server/state";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;

d("database (Postgres + RLS)", () => {
  const pool = new Pool({ connectionString: url });
  const repo = new PgRepo(pool);
  const A = randomUUID();
  const B = randomUUID();

  async function asUser(uid: string | null, sql: string, params: unknown[] = []) {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query(`set local role ${uid ? "authenticated" : "anon"}`);
      if (uid) await c.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
      const r = await c.query(sql, params);
      await c.query("rollback");
      return r;
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  }

  beforeAll(async () => {
    await pool.query("drop schema if exists public cascade; create schema public; drop schema if exists auth cascade;");
    await pool.query("grant all on schema public to public");
    await pool.query(fs.readFileSync(path.resolve("tests/db/supabase-stub.sql"), "utf8"));
    await pool.query(fs.readFileSync(path.resolve("supabase/migrations/0001_core_schema.sql"), "utf8"));
    // Supabase grants table privileges to these roles by default; RLS then restricts rows.
    await pool.query("grant select, insert, update, delete on all tables in schema public to anon, authenticated");
    for (const [id, email] of [[A, "a@example.com"], [B, "b@example.com"]]) {
      await pool.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
    }
    const now = new Date().toISOString();
    await applyOps(repo, A, [{ op: "goal", id: randomUUID(), text: "A goal", status: "active", createdAt: now }, { op: "mood", id: randomUUID(), mood: 2, feelings: ["Sad"], context: "checkin", day: null, createdAt: now }], false);
    await applyOps(repo, B, [{ op: "goal", id: randomUUID(), text: "B goal", status: "active", createdAt: now }], false);
  });

  afterAll(async () => {
    await pool.end();
  });

  it("signup trigger creates a profile", async () => {
    const r = await pool.query("select count(*)::int n from profiles");
    expect(r.rows[0].n).toBe(2);
  });

  it("a user sees only their own rows", async () => {
    const goals = await asUser(A, "select user_id from personal_goals");
    expect(goals.rows.map((r) => r.user_id)).toEqual([A]);
    const profiles = await asUser(A, "select id from profiles");
    expect(profiles.rows.map((r) => r.id)).toEqual([A]);
  });

  it("a user cannot write rows for someone else", async () => {
    await expect(asUser(A, "insert into personal_goals (id, user_id, text_enc) values ($1, $2, 'x')", [randomUUID(), B])).rejects.toThrow(/row-level security/);
    const upd = await asUser(A, "update personal_goals set status = 'done' where user_id = $1", [B]);
    expect(upd.rowCount).toBe(0);
    const del = await asUser(A, "delete from mood_checkins where user_id <> $1", [A]);
    expect(del.rowCount).toBe(0);
  });

  it("clients can never read encryption keys, payment internals, webhooks or audit logs", async () => {
    for (const t of ["user_keys", "payment_transactions", "webhook_events", "audit_events", "journey_content"]) {
      const r = await asUser(A, `select * from ${t}`);
      expect(r.rowCount, t).toBe(0);
    }
    expect((await pool.query("select count(*)::int n from user_keys")).rows[0].n).toBe(2);
  });

  it("clients cannot self-grant entitlements or admin role", async () => {
    await expect(asUser(A, "insert into entitlements (user_id, product, status) values ($1, 'patchup_complete', 'active')", [A])).rejects.toThrow(/row-level security/);
    const r = await asUser(A, "update profiles set role = 'admin' where id = $1", [A]);
    expect(r.rowCount).toBe(0);
  });

  it("anonymous (logged-out) clients see no personal data", async () => {
    const r = await asUser(null, "select * from personal_goals");
    expect(r.rowCount).toBe(0);
    const j = await asUser(null, "select count(*)::int n from journey_days");
    expect(j.rows[0].n).toBe(30);
  });

  it("stores journal text only as ciphertext", async () => {
    const r = await pool.query("select text_enc from personal_goals");
    for (const row of r.rows) expect(row.text_enc).not.toMatch(/goal/);
    const s = await loadState(repo, A);
    expect(s.goals[0].text).toBe("A goal");
  });

  it("payments: idempotent transactions, webhook dedupe, grant/revoke", async () => {
    const orderId = randomUUID();
    const now = new Date().toISOString();
    await repo.createOrder({ id: orderId, userId: A, provider: "sandbox", providerOrderId: "order_x", amountCents: 1999, currency: "USD", status: "created", createdAt: now, updatedAt: now });
    const tx = { id: randomUUID(), orderId, providerPaymentId: "pay_x", kind: "payment" as const, status: "captured", amountCents: 1999, createdAt: now };
    expect(await repo.recordTransaction(tx)).toBe(true);
    expect(await repo.recordTransaction({ ...tx, id: randomUUID() })).toBe(false);
    expect(await repo.markWebhookProcessed("evt_1", "payment.captured")).toBe(true);
    expect(await repo.markWebhookProcessed("evt_1", "payment.captured")).toBe(false);
    await repo.grantEntitlement(A, "patchup_complete", orderId, "test");
    await repo.grantEntitlement(A, "patchup_complete", orderId, "test");
    expect((await repo.getEntitlement(A, "patchup_complete"))?.status).toBe("active");
    const visible = await asUser(A, "select status from entitlements");
    expect(visible.rows).toEqual([{ status: "active" }]);
    expect((await asUser(B, "select * from entitlements")).rowCount).toBe(0);
    await repo.revokeEntitlement(A, "patchup_complete", "refund");
    expect((await repo.getEntitlement(A, "patchup_complete"))?.status).toBe("revoked");
    const m = await repo.metrics("patchup_complete");
    expect(m.revenueCents).toBe(1999);
    expect(m.totalUsers).toBe(2);
  });

  it("completed days are never downgraded", async () => {
    const t = new Date().toISOString();
    await repo.upsertDayProgress(A, { day: 1, status: "completed", step: 6, oneMinute: false, contentVersion: "v", startedAt: t, completedAt: t, updatedAt: t });
    await repo.upsertDayProgress(A, { day: 1, status: "in_progress", step: 2, oneMinute: false, contentVersion: "v", startedAt: t, completedAt: null, updatedAt: t });
    expect((await repo.listDayProgress(A))[0].status).toBe("completed");
  });

  it("deleting a user cascades personal data, destroys the key, retains anonymised payment rows", async () => {
    await pool.query("delete from auth.users where id = $1", [A]);
    expect(await repo.getProfile(A)).toBeNull();
    expect(await repo.getWrappedKey(A)).toBeNull();
    expect((await pool.query("select count(*)::int n from personal_goals where user_id = $1", [A])).rows[0].n).toBe(0);
    const o = await pool.query("select user_id from payment_orders where provider_order_id = 'order_x'");
    expect(o.rows[0].user_id).toBeNull();
  });
});
