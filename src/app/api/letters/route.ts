import { randomUUID } from "node:crypto";
import { z } from "zod";
import { json, limit, parseBody, requireUser, route } from "@/lib/server/api";
import { hasPremium } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";
import { userVault } from "@/lib/server/vault";

const letter = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["unsent", "future"]),
  recipient: z.string().max(80),
  body: z.string().min(1).max(20_000),
  opensAt: z.string().max(40).nullable().optional(),
});

async function premiumUser() {
  const user = await requireUser();
  if (!(await hasPremium(repo(), user.id))) return { user, locked: true };
  return { user, locked: false };
}

export const GET = route(async () => {
  const { user, locked } = await premiumUser();
  if (locked) return json({ locked: true }, 402);
  const r = repo();
  const vault = await userVault(r, user.id);
  const now = Date.now();
  const letters = (await r.listLetters(user.id)).map((l) => {
    // Future-self letters stay sealed on the server until their opening date.
    const sealed = !!l.opensAt && Date.parse(l.opensAt) > now;
    return {
      id: l.id, kind: l.kind, archived: l.archived, sealedAt: l.sealedAt, opensAt: l.opensAt, createdAt: l.createdAt,
      recipient: vault.open("letter-recipient", l.recipientEnc),
      body: sealed ? null : vault.open("letter-body", l.bodyEnc),
      sealed,
    };
  });
  return json({ locked: false, letters });
});

export const POST = route(async (req: Request) => {
  limit(req, "letters", 30);
  const { user, locked } = await premiumUser();
  if (locked) return json({ locked: true }, 402);
  const b = await parseBody(req, letter);
  const r = repo();
  const vault = await userVault(r, user.id);
  const nowIso = new Date().toISOString();
  const opensAt = b.kind === "future" && b.opensAt && !Number.isNaN(Date.parse(b.opensAt)) ? new Date(b.opensAt).toISOString() : null;
  const id = b.id ?? randomUUID();
  await r.addLetter(user.id, {
    id, kind: b.kind, recipientEnc: vault.seal("letter-recipient", b.recipient || (b.kind === "future" ? "Future me" : "Unsent")),
    bodyEnc: vault.seal("letter-body", b.body), sealedAt: nowIso, opensAt, archived: false, createdAt: nowIso,
  });
  return json({ ok: true, id });
});
