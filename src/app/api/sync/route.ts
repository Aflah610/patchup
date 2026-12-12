import { limit, json, parseBody, requireUser, route } from "@/lib/server/api";
import { hasPremium } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";
import { applyOps } from "@/lib/server/state";
import { syncBatch } from "@/lib/sync-schema";

export const POST = route(async (req: Request) => {
  limit(req, "sync", 120);
  const user = await requireUser();
  const { ops } = await parseBody(req, syncBatch, 256_000);
  const result = await applyOps(repo(), user.id, ops, await hasPremium(repo(), user.id));
  return json({ ok: true, ...result });
});
