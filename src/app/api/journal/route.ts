import { randomUUID } from "node:crypto";
import { z } from "zod";
import { json, limit, parseBody, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { userVault } from "@/lib/server/vault";

const entry = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["journal", "thought_park", "night"]).default("journal"),
  prompt: z.string().max(300).nullable().optional(),
  body: z.string().min(1).max(20_000),
  mood: z.number().int().min(1).max(5).nullable().optional(),
  createdAt: z.string().max(40).optional(),
});

export const GET = route(async () => {
  const user = await requireUser();
  const r = repo();
  const vault = await userVault(r, user.id);
  const rows = await r.listJournal(user.id);
  return json({
    entries: rows.map((e) => {
      const { prompt, body } = vault.openJson<{ prompt: string | null; body: string }>(`journal:${e.kind}`, e.bodyEnc);
      return { id: e.id, kind: e.kind, mood: e.mood, prompt, body, createdAt: e.createdAt, updatedAt: e.updatedAt };
    }),
  });
});

export const POST = route(async (req: Request) => {
  limit(req, "journal", 60);
  const user = await requireUser();
  const b = await parseBody(req, entry);
  const r = repo();
  const vault = await userVault(r, user.id);
  const nowIso = new Date().toISOString();
  const id = b.id ?? randomUUID();
  await r.upsertJournal(user.id, {
    id, kind: b.kind, day: null, mood: b.mood ?? null,
    bodyEnc: vault.sealJson(`journal:${b.kind}`, { prompt: b.prompt ?? null, body: b.body }),
    createdAt: b.createdAt && !Number.isNaN(Date.parse(b.createdAt)) ? b.createdAt : nowIso, updatedAt: nowIso,
  });
  return json({ ok: true, id });
});
