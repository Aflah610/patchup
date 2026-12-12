import { NextResponse } from "next/server";
import { limit, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { loadState } from "@/lib/server/state";
import { userVault } from "@/lib/server/vault";

/** Full, decrypted export of everything we hold for the signed-in user. */
export const GET = route(async (req: Request) => {
  limit(req, "export", 5);
  const user = await requireUser();
  const r = repo();
  const vault = await userVault(r, user.id);
  const raw = await r.exportAll(user.id);
  const journal = (await r.listJournal(user.id)).map((e) => ({ id: e.id, kind: e.kind, mood: e.mood, createdAt: e.createdAt, ...vault.openJson<object>(`journal:${e.kind}`, e.bodyEnc) }));
  const letters = (await r.listLetters(user.id)).map((l) => ({
    id: l.id, kind: l.kind, archived: l.archived, sealedAt: l.sealedAt, opensAt: l.opensAt,
    recipient: vault.open("letter-recipient", l.recipientEnc), body: vault.open("letter-body", l.bodyEnc),
  }));
  const data = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    state: await loadState(r, user.id),
    journal,
    letters,
    purchases: { entitlements: raw.entitlements, orders: raw.orders },
    notificationPreferences: raw.notificationPreferences,
  };
  await r.audit({ actorId: user.id, action: "account.exported", targetUserId: user.id, meta: {} });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="patchup-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
});
