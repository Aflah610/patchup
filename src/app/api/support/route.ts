import { randomUUID } from "node:crypto";
import { z } from "zod";
import { json, limit, parseBody, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { getSessionUser } from "@/lib/server/session";

export const POST = route(async (req: Request) => {
  limit(req, "support", 5);
  const user = await getSessionUser();
  const b = await parseBody(req, z.object({ kind: z.enum(["access", "payment", "deletion", "safety", "other"]), message: z.string().min(1).max(2000) }));
  await repo().addSupportRequest({ id: randomUUID(), userId: user?.id ?? null, kind: b.kind, status: "open", message: b.message, createdAt: new Date().toISOString(), resolvedAt: null });
  return json({ ok: true });
});
