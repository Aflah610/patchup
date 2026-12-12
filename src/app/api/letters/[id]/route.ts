import { z } from "zod";
import { HttpError, json, parseBody, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const b = await parseBody(req, z.object({ archived: z.boolean() }));
  if (!(await repo().updateLetter(user.id, (await ctx.params).id, b))) throw new HttpError(404, "Letter not found.");
  return json({ ok: true });
});

export const DELETE = route(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  if (!(await repo().deleteLetter(user.id, (await ctx.params).id))) throw new HttpError(404, "Letter not found.");
  return json({ ok: true });
});
