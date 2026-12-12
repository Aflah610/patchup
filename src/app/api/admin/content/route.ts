import { randomUUID } from "node:crypto";
import { z } from "zod";
import { CONTENT_VERSION } from "@/content/outline";
import { HttpError, json, parseBody, requireAdmin, route } from "@/lib/server/api";
import { clearPublishedContentCache } from "@/lib/server/content";
import { repo } from "@/lib/server/repo";

const dayOverride = z
  .object({
    title: z.string().max(120),
    checkInPrompt: z.string().max(300),
    completion: z.string().max(300),
    activityIntro: z.string().max(500),
    learn: z.object({ heading: z.string().max(160), body: z.array(z.string().max(1200)).max(6), basedOn: z.string().max(200) }).partial(),
    realWorld: z.object({ title: z.string().max(160), body: z.string().max(1200) }).partial(),
    reflection: z.object({ prompts: z.array(z.string().max(300)).max(4) }).partial(),
  })
  .partial()
  .strict();

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), id: z.string().uuid().optional(), version: z.string().min(1).max(40), notes: z.string().max(2000), overrides: z.record(z.string().regex(/^([1-9]|[12]\d|30)$/), dayOverride) }),
  z.object({ action: z.literal("publish"), id: z.string().uuid(), reviewerConfirmed: z.literal(true) }),
]);

export const GET = route(async () => {
  await requireAdmin();
  return json({ baseVersion: CONTENT_VERSION, versions: await repo().listContentVersions() });
});

export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const b = await parseBody(req, body, 512_000);
  const r = repo();
  if (b.action === "save") {
    const existing = b.id ? (await r.listContentVersions()).find((v) => v.id === b.id) : null;
    if (existing && existing.status !== "draft") throw new HttpError(409, "Published versions can't be edited. Create a new draft.");
    const id = b.id ?? randomUUID();
    await r.saveContentVersion({ id, version: b.version, status: "draft", notes: b.notes, overrides: b.overrides, createdBy: admin.id, createdAt: existing?.createdAt ?? new Date().toISOString(), publishedAt: null });
    await r.audit({ actorId: admin.id, action: "content.draft_saved", targetUserId: null, meta: { id, version: b.version } });
    return json({ ok: true, id });
  }
  await r.publishContentVersion(b.id);
  clearPublishedContentCache();
  await r.audit({ actorId: admin.id, action: "content.published", targetUserId: null, meta: { id: b.id, reviewerConfirmed: true } });
  return json({ ok: true });
});
