import { HttpError, json, requireUser, route } from "@/lib/server/api";
import { toolContent, type ToolId } from "@/lib/server/content";
import { hasPremium } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = (await ctx.params).id as ToolId;
  const tool = toolContent[id];
  if (!tool) throw new HttpError(404, "Not found.");
  if (tool.premium) {
    const user = await requireUser();
    if (!(await hasPremium(repo(), user.id))) return json({ locked: true }, 402);
  }
  return json({ locked: false, data: tool.data });
});
