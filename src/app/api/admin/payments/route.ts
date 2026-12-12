import { json, requireAdmin, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";

export const GET = route(async () => {
  await requireAdmin();
  return json({ transactions: await repo().listTransactions(200) });
});
