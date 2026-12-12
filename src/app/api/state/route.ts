import { json, requireUser, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { loadState } from "@/lib/server/state";

export const GET = route(async () => {
  const user = await requireUser();
  return json(await loadState(repo(), user.id));
});
