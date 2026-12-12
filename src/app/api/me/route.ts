import { authMode, dbMode, paymentsMode } from "@/lib/env";
import { json, route } from "@/lib/server/api";
import { hasPremium } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";
import { getSessionUser } from "@/lib/server/session";

export const GET = route(async () => {
  const user = await getSessionUser();
  return json({
    user: user ? { id: user.id, email: user.email, isAnonymous: user.isAnonymous, isAdmin: user.role === "admin" } : null,
    premium: user ? await hasPremium(repo(), user.id) : false,
    modes: { auth: authMode, db: dbMode, payments: paymentsMode },
  });
});
