import { z } from "zod";
import { authMode } from "@/lib/env";
import { json, limit, parseBody, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { signOut, supabaseAdmin } from "@/lib/server/session";

/**
 * Permanent deletion. Removes all personal rows and the wrapped data key
 * (so any ciphertext in backups becomes unreadable). Payment records are
 * kept without personal content for accounting, as described in the privacy notice.
 */
export const POST = route(async (req: Request) => {
  limit(req, "delete", 5);
  const user = await requireUser();
  await parseBody(req, z.object({ confirm: z.literal("DELETE") }));
  const r = repo();
  await r.audit({ actorId: user.id, action: "account.deleted", targetUserId: user.id, meta: { by: "self" } });
  await r.deleteUser(user.id);
  if (authMode === "supabase") {
    await supabaseAdmin().auth.admin.deleteUser(user.id);
  }
  await signOut();
  return json({ ok: true });
});
