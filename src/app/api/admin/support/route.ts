import { z } from "zod";
import { authMode } from "@/lib/env";
import { HttpError, json, parseBody, requireAdmin, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { supabaseAdmin } from "@/lib/server/session";

export const GET = route(async () => {
  await requireAdmin();
  const r = repo();
  return json({ requests: await r.listSupportRequests(), audit: await r.listAudit(50) });
});

export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const b = await parseBody(req, z.object({ id: z.string().uuid(), action: z.enum(["resolve", "process_deletion"]) }));
  const r = repo();
  const request = (await r.listSupportRequests()).find((s) => s.id === b.id);
  if (!request) throw new HttpError(404, "Request not found.");
  if (b.action === "process_deletion") {
    if (request.kind !== "deletion" || !request.userId) throw new HttpError(400, "Only a signed-in user's deletion request can delete an account.");
    const uid = request.userId;
    await r.audit({ actorId: admin.id, action: "admin.account_deleted", targetUserId: uid, meta: { requestId: b.id } });
    await r.deleteUser(uid);
    if (authMode === "supabase") await supabaseAdmin().auth.admin.deleteUser(uid);
  }
  await r.resolveSupportRequest(b.id);
  await r.audit({ actorId: admin.id, action: "admin.support_resolved", targetUserId: request.userId, meta: { id: b.id } });
  return json({ ok: true });
});
