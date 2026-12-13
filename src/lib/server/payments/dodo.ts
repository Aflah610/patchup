import { randomUUID } from "node:crypto";
import { Webhook } from "standardwebhooks";
import { brand } from "@/config/brand";
import { env } from "@/lib/env";
import type { Repo } from "../repo/types";
import { PaymentError, hasPremium, settleCapturedPayment } from "./service";

/**
 * Dodo Payments (merchant of record). Used for international cards, which the
 * Razorpay account can't accept. Flow:
 *   1. POST /api/checkout/dodo creates a hosted checkout session; the browser is redirected to it.
 *   2. Dodo sends signed webhooks (Standard Webhooks). payment.succeeded grants access.
 *   3. On return, /api/checkout/dodo/confirm re-fetches the payment from Dodo so access
 *      unlocks immediately even if the webhook is late. Both paths are idempotent.
 */

const PRODUCT = brand.product.id;
const now = () => new Date().toISOString();

export type DodoPayment = {
  payment_id: string;
  status?: string | null;
  total_amount: number;
  currency: string;
  checkout_session_id?: string | null;
  metadata?: Record<string, string> | null;
};

export class DodoClient {
  constructor(
    private apiKey: string,
    public productId: string,
    private environment: "test_mode" | "live_mode",
    private fetchImpl: typeof fetch = fetch,
  ) {}

  private get base() {
    return this.environment === "test_mode" ? "https://test.dodopayments.com" : "https://live.dodopayments.com";
  }

  private async api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const res = await this.fetchImpl(`${this.base}${path}`, {
      method: init?.method ?? "GET",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    if (!res.ok) throw new Error(`Dodo API ${path.split("/")[1]} failed with status ${res.status}`);
    return (await res.json()) as T;
  }

  createCheckout(input: { email: string; metadata: Record<string, string>; returnUrl: string }) {
    return this.api<{ session_id: string; checkout_url?: string | null }>("/checkouts", {
      method: "POST",
      body: {
        product_cart: [{ product_id: this.productId, quantity: 1 }],
        customer: { email: input.email },
        metadata: input.metadata,
        return_url: input.returnUrl,
      },
    });
  }

  getPayment(paymentId: string) {
    return this.api<DodoPayment>(`/payments/${encodeURIComponent(paymentId)}`);
  }
}

export async function createDodoCheckout(
  r: Repo,
  dodo: DodoClient,
  user: { id: string; email: string | null; isAnonymous: boolean },
  appUrl: string,
) {
  if (user.isAnonymous || !user.email) {
    throw new PaymentError("auth", "Please create an account before purchasing, so your purchase is safely linked to you.");
  }
  if (await hasPremium(r, user.id)) return { alreadyOwned: true as const };
  const id = randomUUID();
  let session: { session_id: string; checkout_url?: string | null };
  try {
    session = await dodo.createCheckout({
      email: user.email,
      metadata: { internal_order_id: id, product: PRODUCT },
      returnUrl: `${appUrl.replace(/\/$/, "")}/unlock?checkout=dodo`,
    });
  } catch {
    throw new PaymentError("provider", "We couldn't start checkout right now. You haven't been charged. Please try again shortly.");
  }
  if (!session.checkout_url) throw new PaymentError("provider", "We couldn't start checkout right now. You haven't been charged.");
  await r.createOrder({
    id, userId: user.id, provider: "dodo", providerOrderId: session.session_id, amountCents: brand.product.priceCents,
    currency: brand.product.currency, status: "created", createdAt: now(), updatedAt: now(),
  });
  await r.audit({ actorId: user.id, action: "payment.order_created", targetUserId: user.id, meta: { orderId: id, provider: "dodo" } });
  return { alreadyOwned: false as const, checkoutUrl: session.checkout_url };
}

async function orderForPayment(r: Repo, dodo: DodoClient, p: DodoPayment) {
  let payment = p;
  if (!payment.checkout_session_id) payment = await dodo.getPayment(p.payment_id);
  if (!payment.checkout_session_id) return null;
  const order = await r.getOrderByProviderId(payment.checkout_session_id);
  if (!order || order.provider !== "dodo") return null;
  return { order, payment };
}

/** Grants access for a succeeded payment after checking it matches our order. Idempotent. */
async function settle(r: Repo, order: { id: string; userId: string; amountCents: number; currency: string }, p: DodoPayment, source: string) {
  if (p.status !== "succeeded") return false;
  // The payment must carry this order's id (set on our server-created session),
  // or be at least the USD list price. Country price overrides on the Dodo product
  // can charge less (e.g. USD 5.99 in Pakistan) or another currency, so the id
  // match is what proves the payment belongs to this order.
  const sameCurrency = p.currency.toUpperCase() === order.currency.toUpperCase();
  const ok = p.metadata?.internal_order_id === order.id || (sameCurrency && p.total_amount >= order.amountCents);
  if (!ok) {
    await r.audit({ actorId: null, action: "payment.webhook_mismatch", targetUserId: order.userId, meta: { orderId: order.id, provider: "dodo" } });
    return false;
  }
  await settleCapturedPayment(r, order.id, order.userId, p.payment_id, p.total_amount, source);
  return true;
}

/** Called when the buyer returns from checkout. Never trusts the query string: re-fetches the payment from Dodo. */
export async function confirmDodoReturn(r: Repo, dodo: DodoClient, userId: string, paymentId: string) {
  let payment: DodoPayment;
  try {
    payment = await dodo.getPayment(paymentId);
  } catch {
    throw new PaymentError("provider", "We couldn't confirm the payment yet.");
  }
  const found = await orderForPayment(r, dodo, payment);
  if (!found || found.order.userId !== userId) throw new PaymentError("invalid", "We couldn't find that order.");
  if (!(await settle(r, found.order, payment, "checkout"))) {
    throw new PaymentError("not_paid", "Your payment hasn't completed. If you were charged, access will unlock automatically once it's confirmed.");
  }
  return { ok: true };
}

type DodoEvent = {
  type: string;
  data: DodoPayment & { refund_id?: string; dispute_id?: string; amount?: number | string | null; is_partial?: boolean };
};

export async function handleDodoWebhook(r: Repo, dodo: DodoClient, webhookKey: string, rawBody: string, headers: Record<string, string>) {
  let evt: DodoEvent;
  try {
    evt = new Webhook(webhookKey).verify(rawBody, headers) as DodoEvent;
  } catch {
    return { status: 400 as const, result: "invalid_signature" };
  }
  const eventId = `dodo:${headers["webhook-id"]}`;
  const d = evt.data;

  switch (evt.type) {
    case "payment.succeeded": {
      const found = await orderForPayment(r, dodo, d);
      if (found) await settle(r, found.order, found.payment, "webhook");
      break;
    }
    case "payment.failed":
    case "payment.cancelled": {
      const found = await orderForPayment(r, dodo, d);
      if (!found) break;
      await r.recordTransaction({ id: randomUUID(), orderId: found.order.id, providerPaymentId: d.payment_id, kind: "payment", status: "failed", amountCents: d.total_amount ?? 0, createdAt: now() });
      if (found.order.status !== "paid") await r.setOrderStatus(found.order.id, "failed");
      break;
    }
    case "refund.succeeded": {
      const found = await orderForPayment(r, dodo, { ...d, checkout_session_id: null });
      if (!found || !d.refund_id) break;
      const amount = Number(d.amount ?? 0);
      const inserted = await r.recordTransaction({ id: randomUUID(), orderId: found.order.id, providerPaymentId: d.refund_id, kind: "refund", status: "processed", amountCents: amount, createdAt: now() });
      if (!d.is_partial) {
        await r.revokeEntitlement(found.order.userId, PRODUCT, "refund");
        if (inserted) await r.audit({ actorId: null, action: "entitlement.revoked", targetUserId: found.order.userId, meta: { reason: "refund", orderId: found.order.id } });
      }
      break;
    }
    case "dispute.opened": {
      const found = await orderForPayment(r, dodo, { ...d, checkout_session_id: null });
      if (!found || !d.dispute_id) break;
      const inserted = await r.recordTransaction({ id: randomUUID(), orderId: found.order.id, providerPaymentId: d.dispute_id, kind: "dispute", status: "created", amountCents: Math.round(Number(d.amount ?? 0)), createdAt: now() });
      await r.revokeEntitlement(found.order.userId, PRODUCT, "chargeback");
      if (inserted) await r.audit({ actorId: null, action: "entitlement.revoked", targetUserId: found.order.userId, meta: { reason: "chargeback", orderId: found.order.id } });
      break;
    }
    case "dispute.won":
    case "dispute.cancelled": {
      const found = await orderForPayment(r, dodo, { ...d, checkout_session_id: null });
      if (!found) break;
      await r.grantEntitlement(found.order.userId, PRODUCT, found.order.id, "dispute_won");
      await r.audit({ actorId: null, action: "entitlement.granted", targetUserId: found.order.userId, meta: { reason: evt.type } });
      break;
    }
    default:
      break;
  }
  const firstTime = await r.markWebhookProcessed(eventId, evt.type);
  return { status: 200 as const, result: firstTime ? "processed" : "duplicate" };
}

export function dodoClient() {
  return new DodoClient(env.dodoApiKey, env.dodoProductId, env.dodoEnvironment);
}
