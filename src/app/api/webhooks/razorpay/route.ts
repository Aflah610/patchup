import { json, route } from "@/lib/server/api";
import { razorpayWebhookProvider } from "@/lib/server/payments/provider";
import { handleWebhook } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

export const POST = route(async (req: Request) => {
  const raw = await req.text();
  if (raw.length > 512_000) return json({ error: "too large" }, 413);
  const res = await handleWebhook(
    repo(),
    razorpayWebhookProvider(),
    raw,
    req.headers.get("x-razorpay-signature"),
    req.headers.get("x-razorpay-event-id"),
  );
  return json({ result: res.result }, res.status);
});
