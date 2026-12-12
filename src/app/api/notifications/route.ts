import { z } from "zod";
import { json, parseBody, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";

const body = z.object({
  enabled: z.boolean(),
  reminderTime: z.string().regex(/^[0-2]\d:[0-5]\d$/).nullable(),
  timezone: z.string().max(60).nullable(),
  quietHours: z.boolean(),
});

export const GET = route(async () => {
  const user = await requireUser();
  return json((await repo().getNotificationPrefs(user.id)) ?? { enabled: false, reminderTime: null, timezone: null, quietHours: true });
});

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await repo().setNotificationPrefs(user.id, await parseBody(req, body));
  return json({ ok: true });
});
