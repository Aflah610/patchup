import { z } from "zod";
import { brand } from "@/config/brand";
import { HttpError, json, parseBody, requireAdmin, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";

/** Look up a customer's access by email (support), and grant/revoke with an audited reason. */
export const POST = route(async (req: Request) => {
  const admin = await requireAdmin();
  const b = await parseBody(
    req,
    z.object({ email: z.string().email(), action: z.enum(["lookup", "grant", "revoke"]), reason: z.string().max(200).optional() }),
  );
  const r = repo();
  const profile = await r.findProfileByEmail(b.email);
  if (!profile) throw new HttpError(404, "No account with that email.");
  if (b.action !== "lookup") {
    if (!b.reason || b.reason.length < 5) throw new HttpError(400, "Please give a reason (it is recorded in the audit log).");
    if (b.action === "grant") await r.grantEntitlement(profile.id, brand.product.id, null, `admin:${b.reason}`);
    else await r.revokeEntitlement(profile.id, brand.product.id, `admin:${b.reason}`);
    await r.audit({ actorId: admin.id, action: `admin.entitlement.${b.action}`, targetUserId: profile.id, meta: { reason: b.reason } });
  } else {
    await r.audit({ actorId: admin.id, action: "admin.entitlement.lookup", targetUserId: profile.id, meta: {} });
  }
  const ent = await r.getEntitlement(profile.id, brand.product.id);
  return json({ user: { id: profile.id, email: profile.email, createdAt: profile.createdAt }, entitlement: ent });
});
