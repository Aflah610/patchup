import { z } from "zod";
import { HttpError, json, limit, parseBody, route } from "@/lib/server/api";
import { requestPasswordReset, signIn, signOut, signUp, startAnonymous, updatePassword } from "@/lib/server/session";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("anonymous") }),
  z.object({ action: z.literal("signup"), email: z.string().email().max(200), password: z.string().min(8).max(200) }),
  z.object({ action: z.literal("signin"), email: z.string().email().max(200), password: z.string().min(1).max(200) }),
  z.object({ action: z.literal("signout") }),
  z.object({ action: z.literal("reset"), email: z.string().email().max(200) }),
  z.object({ action: z.literal("update-password"), password: z.string().min(8).max(200) }),
]);

export const POST = route(async (req: Request) => {
  limit(req, "auth", 20);
  const b = await parseBody(req, body);
  let res;
  switch (b.action) {
    case "anonymous": res = await startAnonymous(); break;
    case "signup": res = await signUp(b.email, b.password); break;
    case "signin": res = await signIn(b.email, b.password); break;
    case "signout": await signOut(); res = { ok: true as const }; break;
    case "reset": res = await requestPasswordReset(b.email); break;
    case "update-password": res = await updatePassword(b.password); break;
  }
  if (!res.ok) throw new HttpError(400, res.error);
  return json(res);
});
