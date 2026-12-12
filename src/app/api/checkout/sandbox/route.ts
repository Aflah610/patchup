import { z } from "zod";
import { paymentsMode } from "@/lib/env";
import { HttpError, json, parseBody, requireUser, route } from "@/lib/server/api";
import { SandboxProvider } from "@/lib/server/payments/provider";
import { repo } from "@/lib/server/repo";

/** Sandbox-only stand-in for Razorpay Checkout. Unavailable once real keys are set. */
export const POST = route(async (req: Request) => {
  if (paymentsMode !== "sandbox") throw new HttpError(404, "Not found.");
  const user = await requireUser();
  const b = await parseBody(req, z.object({ orderId: z.string().max(100), outcome: z.enum(["success", "failure"]) }));
  const order = await repo().getOrderByProviderId(b.orderId);
  if (!order || order.userId !== user.id) throw new HttpError(404, "Order not found.");
  return json(SandboxProvider.simulateCheckout(order.providerOrderId, order.amountCents, order.currency, b.outcome));
});
