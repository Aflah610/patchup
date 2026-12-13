import { dodoConfigured, env } from "@/lib/env";
import { json, route } from "@/lib/server/api";
import { dodoClient, handleDodoWebhook } from "@/lib/server/payments/dodo";
import { repo } from "@/lib/server/repo";

export const POST = route(async (req: Request) => {
  if (!dodoConfigured || !env.dodoWebhookKey) return json({ error: "not configured" }, 404);
  const raw = await req.text();
  if (raw.length > 512_000) return json({ error: "too large" }, 413);
  const headers = {
    "webhook-id": req.headers.get("webhook-id") ?? "",
    "webhook-signature": req.headers.get("webhook-signature") ?? "",
    "webhook-timestamp": req.headers.get("webhook-timestamp") ?? "",
  };
  const res = await handleDodoWebhook(repo(), dodoClient(), env.dodoWebhookKey, raw, headers);
  return json({ result: res.result }, res.status);
});
