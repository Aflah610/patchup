import { createHash, randomUUID } from "node:crypto";
import { brand } from "@/config/brand";
import type { Repo } from "../repo/types";
import type { PaymentProvider } from "./provider";
import { USD_PRICE, type CheckoutPrice } from "./routing";

const PRODUCT = brand.product.id;
const now = () => new Date().toISOString();

export class PaymentError extends Error {
  constructor(public code: "auth" | "invalid" | "signature" | "mismatch" | "not_paid" | "provider", message: string) {
    super(message);
  }
}

export async function hasPremium(r: Repo, userId: string) {
  const e = await r.getEntitlement(userId, PRODUCT);
  return e?.status === "active";
}

/** Step 2: backend creates (or reuses) a payment order. */
export async function createCheckoutOrder(
  r: Repo,
  p: PaymentProvider,
  user: { id: string; email: string | null; isAnonymous: boolean },
  price: CheckoutPrice = USD_PRICE,
) {
  if (user.isAnonymous || !user.email) {
    throw new PaymentError("auth", "Please create an account before purchasing, so your purchase is safely linked to you.");
  }
  if (await hasPremium(r, user.id)) return { alreadyOwned: true as const };

  const open = await r.findOpenOrder(user.id);
  if (open && open.provider === p.name && open.amountCents === price.amountCents && open.currency === price.currency) {
    return { alreadyOwned: false as const, order: open, keyId: p.publicKeyId };
  }

  const id = randomUUID();
  let providerOrder: { id: string };
  try {
    providerOrder = await p.createOrder({
      amountCents: price.amountCents,
      currency: price.currency,
      receipt: id.slice(0, 32),
      notes: { product: PRODUCT, internal_order_id: id },
    });
  } catch {
    throw new PaymentError("provider", "We couldn't start checkout right now. You haven't been charged. Please try again shortly.");
  }
  const order = {
    id, userId: user.id, provider: p.name, providerOrderId: providerOrder.id, amountCents: price.amountCents,
    currency: price.currency, status: "created" as const, createdAt: now(), updatedAt: now(),
  };
  await r.createOrder(order);
  await r.audit({ actorId: user.id, action: "payment.order_created", targetUserId: user.id, meta: { orderId: id } });
  return { alreadyOwned: false as const, order, keyId: p.publicKeyId };
}

export async function settleCapturedPayment(r: Repo, orderId: string, userId: string, paymentId: string, amountCents: number, source: string) {
  await r.recordTransaction({
    id: randomUUID(), orderId, providerPaymentId: paymentId, kind: "payment", status: "captured", amountCents, createdAt: now(),
  });
  await r.setOrderStatus(orderId, "paid");
  const before = await r.getEntitlement(userId, PRODUCT);
  await r.grantEntitlement(userId, PRODUCT, orderId, `payment:${source}`);
  if (before?.status !== "active") {
    await r.audit({ actorId: null, action: "entitlement.granted", targetUserId: userId, meta: { orderId, source } });
  }
}

/**
 * Steps 4-6: verify the checkout handoff on the server. The client's success
 * callback is never trusted on its own: we check the HMAC signature AND fetch
 * the payment from the provider to confirm amount, currency and status.
 */
export async function verifyCheckout(
  r: Repo,
  p: PaymentProvider,
  userId: string,
  body: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
) {
  const order = await r.getOrderByProviderId(body.razorpay_order_id);
  if (!order || order.userId !== userId) throw new PaymentError("invalid", "We couldn't find that order.");
  if (!p.verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    await r.audit({ actorId: userId, action: "payment.signature_invalid", targetUserId: userId, meta: { orderId: order.id } });
    throw new PaymentError("signature", "We couldn't verify this payment.");
  }
  let payment = await p.fetchPayment(body.razorpay_payment_id);
  if (payment.orderId !== order.providerOrderId || payment.amountCents !== order.amountCents || payment.currency !== order.currency) {
    throw new PaymentError("mismatch", "Payment details didn't match the order.");
  }
  if (payment.status === "authorized") {
    payment = await p.capturePayment(payment.id, order.amountCents, order.currency);
  }
  if (payment.status !== "captured") {
    await r.setOrderStatus(order.id, payment.status === "failed" ? "failed" : "attempted");
    throw new PaymentError("not_paid", "Your payment hasn't completed. If you were charged, access will unlock automatically once it's confirmed.");
  }
  await settleCapturedPayment(r, order.id, userId, payment.id, payment.amountCents, "checkout");
  return { ok: true };
}

type WebhookEnvelope = {
  event: string;
  payload: {
    payment?: { entity: { id: string; order_id: string; amount: number; currency: string; status: string; amount_refunded?: number } };
    order?: { entity: { id: string } };
    refund?: { entity: { id: string; payment_id: string; amount: number } };
    dispute?: { entity: { id: string; payment_id: string; amount: number } };
  };
};

/**
 * Step 5 + 8: authenticated, idempotent webhook processing.
 * All state changes are themselves idempotent (unique transaction keys,
 * grant/revoke no-ops), so duplicate or concurrent deliveries are safe.
 */
export async function handleWebhook(r: Repo, p: PaymentProvider, rawBody: string, signature: string | null, eventIdHeader: string | null) {
  if (!signature || !p.verifyWebhookSignature(rawBody, signature)) {
    return { status: 400 as const, result: "invalid_signature" };
  }
  const eventId = eventIdHeader || "sha256:" + createHash("sha256").update(rawBody).digest("hex");
  let evt: WebhookEnvelope;
  try {
    evt = JSON.parse(rawBody) as WebhookEnvelope;
  } catch {
    return { status: 400 as const, result: "invalid_json" };
  }

  const payment = evt.payload.payment?.entity;
  const findOrder = async () => (payment?.order_id ? r.getOrderByProviderId(payment.order_id) : null);

  switch (evt.event) {
    case "payment.captured":
    case "order.paid": {
      const order = await findOrder();
      if (!order || !payment) break;
      if (payment.amount !== order.amountCents || payment.currency !== order.currency) {
        await r.audit({ actorId: null, action: "payment.webhook_mismatch", targetUserId: order.userId, meta: { orderId: order.id } });
        break;
      }
      if (payment.status !== "captured") break;
      await settleCapturedPayment(r, order.id, order.userId, payment.id, payment.amount, "webhook");
      break;
    }
    case "payment.failed": {
      const order = await findOrder();
      if (!order || !payment) break;
      await r.recordTransaction({ id: randomUUID(), orderId: order.id, providerPaymentId: payment.id, kind: "payment", status: "failed", amountCents: payment.amount, createdAt: now() });
      await r.setOrderStatus(order.id, "failed");
      break;
    }
    case "refund.processed": {
      const refund = evt.payload.refund?.entity;
      const order = await findOrder();
      if (!order || !refund) break;
      const inserted = await r.recordTransaction({ id: randomUUID(), orderId: order.id, providerPaymentId: refund.id, kind: "refund", status: "processed", amountCents: refund.amount, createdAt: now() });
      const refundedTotal = payment?.amount_refunded ?? refund.amount;
      if (refundedTotal >= order.amountCents) {
        await r.revokeEntitlement(order.userId, PRODUCT, "refund");
        if (inserted) await r.audit({ actorId: null, action: "entitlement.revoked", targetUserId: order.userId, meta: { reason: "refund", orderId: order.id } });
      }
      break;
    }
    case "payment.dispute.created": {
      const dispute = evt.payload.dispute?.entity;
      const order = await findOrder();
      if (!order || !dispute) break;
      const inserted = await r.recordTransaction({ id: randomUUID(), orderId: order.id, providerPaymentId: dispute.id, kind: "dispute", status: "created", amountCents: dispute.amount, createdAt: now() });
      await r.revokeEntitlement(order.userId, PRODUCT, "chargeback");
      if (inserted) await r.audit({ actorId: null, action: "entitlement.revoked", targetUserId: order.userId, meta: { reason: "chargeback", orderId: order.id } });
      break;
    }
    case "payment.dispute.won": {
      const order = await findOrder();
      if (!order) break;
      await r.grantEntitlement(order.userId, PRODUCT, order.id, "dispute_won");
      await r.audit({ actorId: null, action: "entitlement.granted", targetUserId: order.userId, meta: { reason: "dispute_won" } });
      break;
    }
    default:
      // Acknowledge events we don't act on so the provider stops retrying.
      break;
  }

  const firstTime = await r.markWebhookProcessed(eventId, evt.event);
  return { status: 200 as const, result: firstTime ? "processed" : "duplicate" };
}
