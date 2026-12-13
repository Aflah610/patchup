import { brand } from "@/config/brand";
import { env } from "@/lib/env";
import { buyerCountry, checkoutPlan } from "@/lib/server/payments/routing";
import { createDodoCheckout, dodoClient } from "@/lib/server/payments/dodo";
import { HttpError, json, limit, requireUser, route } from "@/lib/server/api";
import { paymentProvider } from "@/lib/server/payments/provider";
import { createCheckoutOrder, PaymentError } from "@/lib/server/payments/service";
import { repo } from "@/lib/server/repo";

export const POST = route(async (req: Request) => {
  limit(req, "checkout", 10);
  const user = await requireUser();
  try {
    const plan = checkoutPlan(buyerCountry(req.headers));
    if (plan.provider === "dodo") {
      const res = await createDodoCheckout(repo(), dodoClient(), user, env.appUrl);
      if (res.alreadyOwned) return json({ alreadyOwned: true });
      return json({ alreadyOwned: false, provider: "dodo", checkoutUrl: res.checkoutUrl });
    }
    const p = paymentProvider();
    const res = await createCheckoutOrder(repo(), p, user, plan.price);
    if (res.alreadyOwned) return json({ alreadyOwned: true });
    return json({
      alreadyOwned: false,
      provider: p.name,
      keyId: res.keyId,
      orderId: res.order.providerOrderId,
      amount: res.order.amountCents,
      currency: res.order.currency,
      name: brand.name,
      description: brand.product.name,
      email: user.email,
    });
  } catch (e) {
    if (e instanceof PaymentError) throw new HttpError(e.code === "auth" ? 401 : 502, e.message);
    throw e;
  }
});
