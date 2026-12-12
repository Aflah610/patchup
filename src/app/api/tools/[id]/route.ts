import { HttpError, json, PRIVATE_CONTENT_CACHE, requireUser, route } from "@/lib/server/api";
import { toolContent, type ToolId } from "@/lib/server/content";
import { hasPremium } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const id = (await ctx.params).id;
  if (!Object.hasOwn(toolContent, id)) throw new HttpError(404, "Not found.");
  const tool = toolContent[id as ToolId];
  if (tool.premium) {
    const user = await requireUser();
    if (!(await hasPremium(repo(), user.id))) return json({ locked: true }, 402);
  }
  return json({ locked: false, data: tool.data }, 200, PRIVATE_CONTENT_CACHE);
});
