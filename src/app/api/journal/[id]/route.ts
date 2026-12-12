import { HttpError, json, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";

export const DELETE = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const ok = await repo().deleteJournal(user.id, (await ctx.params).id);
  if (!ok) throw new HttpError(404, "Entry not found.");
  return json({ ok: true });
});
