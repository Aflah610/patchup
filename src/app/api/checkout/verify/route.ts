import { z } from "zod";
import { HttpError, json, limit, parseBody, requireUser, route } from "@/lib/server/api";
import { paymentProvider } from "@/lib/server/payments/provider";
import { PaymentError, verifyCheckout } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

const body = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export const POST = route(async (req: Request) => {
  limit(req, "verify", 20);
  const user = await requireUser();
  const b = await parseBody(req, body);
  try {
    await verifyCheckout(repo(), paymentProvider(), user.id, b);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof PaymentError) throw new HttpError(e.code === "not_paid" ? 409 : 400, e.message);
    throw e;
  }
});
