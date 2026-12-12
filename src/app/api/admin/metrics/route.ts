import { brand } from "@/config/brand";
import { json, requireAdmin, route } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";

export const GET = route(async () => {
  await requireAdmin();
  return json(await repo().metrics(brand.product.id));
});
