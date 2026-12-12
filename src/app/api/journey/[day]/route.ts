import { brand } from "@/config/brand";
import { outline } from "@/content/outline";
import { HttpError, json, requireUser, route } from "@/lib/server/api";
import { resolveDay } from "@/lib/server/content";
import { hasPremium } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

/** Session content is served only from here; days beyond the free tier require an active entitlement. */
export const GET = route(async (_req: Request, ctx: { params: Promise<{ day: string }> }) => {
  const n = Number((await ctx.params).day);
  if (!Number.isInteger(n) || n < 1 || n > brand.totalDays) throw new HttpError(404, "That day doesn't exist.");
  const user = await requireUser();
  if (n > brand.freeDays && !(await hasPremium(repo(), user.id))) {
    return json({ locked: true, outline: outline.find((o) => o.day === n) }, 402);
  }
  const resolved = await resolveDay(repo(), n);
  if (!resolved) throw new HttpError(404, "That day doesn't exist.");
  return json({ locked: false, version: resolved.version, day: resolved.day });
});
