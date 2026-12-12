import { createHmac, randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { brand } from "@/config/brand";
import { MemoryRepo } from "@/lib/server/repo/memory";
import { RazorpayProvider, SANDBOX_WEBHOOK_SECRET, SandboxProvider, type PaymentProvider, type ProviderPayment } from "@/lib/server/payments/provider";
import { PaymentError, createCheckoutOrder, handleWebhook, hasPremium, verifyCheckout } from "@/lib/server/payments/service";

const KEY_SECRET = "test_key_secret";
const WH_SECRET = "test_webhook_secret";
const hmac = (s: string, d: string) => createHmac("sha256", s).update(d).digest("hex");

/** Fake Razorpay: real RazorpayProvider signature logic, fake HTTP. */
function fakeRazorpay(payments: Map<string, ProviderPayment>) {
  let n = 0;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const u = new URL(url);
    if (u.pathname === "/v1/orders") return new Response(JSON.stringify({ id: `order_${++n}` }), { status: 200 });
    const m = u.pathname.match(/^\/v1\/payments\/([^/]+)(\/capture)?$/);
    if (m) {
      const p = payments.get(m[1]);
      if (!p) return new Response("{}", { status: 404 });
      if (m[2]) p.status = "captured";
      return new Response(JSON.stringify({ id: p.id, order_id: p.orderId, status: p.status, amount: p.amountCents, currency: p.currency }), { status: 200 });
    }
    void init;
    return new Response("{}", { status: 404 });
  }) as unknown as typeof fetch;
  return new RazorpayProvider("rzp_test_key", KEY_SECRET, WH_SECRET, fetchImpl);
}

const user = { id: randomUUID(), email: "buyer@example.com", isAnonymous: false };

describe("payments", () => {
  let repo: MemoryRepo;
  let payments: Map<string, ProviderPayment>;
  let p: PaymentProvider;

  beforeEach(async () => {
    repo = new MemoryRepo();
    payments = new Map();
    p = fakeRazorpay(payments);
    await repo.upsertProfile({ id: user.id, email: user.email });
  });

  async function paidOrder(status: ProviderPayment["status"] = "captured", amount: number = brand.product.priceCents) {
    const res = await createCheckoutOrder(repo, p, user);
    if (res.alreadyOwned) throw new Error("unexpected");
    const payId = `pay_${randomUUID().slice(0, 8)}`;
    payments.set(payId, { id: payId, orderId: res.order.providerOrderId, status, amountCents: amount, currency: "USD" });
    return { order: res.order, payId, sig: hmac(KEY_SECRET, `${res.order.providerOrderId}|${payId}`) };
  }

  function webhook(event: string, payload: object) {
    const body = JSON.stringify({ event, payload });
    return { body, sig: hmac(WH_SECRET, body) };
  }

  it("refuses checkout for anonymous users (purchase must be recoverable)", async () => {
    await expect(createCheckoutOrder(repo, p, { id: "x", email: null, isAnonymous: true })).rejects.toBeInstanceOf(PaymentError);
  });

  it("creates a USD order at the configured price, and reuses an open order", async () => {
    const a = await createCheckoutOrder(repo, p, user);
    const b = await createCheckoutOrder(repo, p, user);
    expect(a.alreadyOwned).toBe(false);
    if (a.alreadyOwned || b.alreadyOwned) throw new Error();
    expect(a.order.amountCents).toBe(1999);
    expect(a.order.currency).toBe("USD");
    expect(b.order.id).toBe(a.order.id);
  });

  it("grants access only after signature AND server-side payment check", async () => {
    const { order, payId, sig } = await paidOrder();
    expect(await hasPremium(repo, user.id)).toBe(false);
    await verifyCheckout(repo, p, user.id, { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: sig });
    expect(await hasPremium(repo, user.id)).toBe(true);
  });

  it("rejects a forged client success callback", async () => {
    const { order, payId } = await paidOrder();
    await expect(
      verifyCheckout(repo, p, user.id, { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: "0".repeat(64) }),
    ).rejects.toMatchObject({ code: "signature" });
    expect(await hasPremium(repo, user.id)).toBe(false);
  });

  it("rejects a payment with the wrong amount", async () => {
    const { order, payId, sig } = await paidOrder("captured", 100);
    await expect(verifyCheckout(repo, p, user.id, { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: sig })).rejects.toMatchObject({ code: "mismatch" });
    expect(await hasPremium(repo, user.id)).toBe(false);
  });

  it("captures authorized payments, and refuses failed ones", async () => {
    const a = await paidOrder("authorized");
    await verifyCheckout(repo, p, user.id, { razorpay_order_id: a.order.providerOrderId, razorpay_payment_id: a.payId, razorpay_signature: a.sig });
    expect(await hasPremium(repo, user.id)).toBe(true);

    const other = { id: randomUUID(), email: "b@example.com", isAnonymous: false };
    const res = await createCheckoutOrder(repo, p, other);
    if (res.alreadyOwned) throw new Error();
    payments.set("pay_fail", { id: "pay_fail", orderId: res.order.providerOrderId, status: "failed", amountCents: 1999, currency: "USD" });
    await expect(
      verifyCheckout(repo, p, other.id, { razorpay_order_id: res.order.providerOrderId, razorpay_payment_id: "pay_fail", razorpay_signature: hmac(KEY_SECRET, `${res.order.providerOrderId}|pay_fail`) }),
    ).rejects.toMatchObject({ code: "not_paid" });
  });

  it("a user cannot verify someone else's order", async () => {
    const { order, payId, sig } = await paidOrder();
    await expect(verifyCheckout(repo, p, randomUUID(), { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: sig })).rejects.toMatchObject({ code: "invalid" });
  });

  it("webhooks: rejects bad signatures", async () => {
    const r = await handleWebhook(repo, p, '{"event":"payment.captured","payload":{}}', "deadbeef", "evt_1");
    expect(r.status).toBe(400);
  });

  it("webhooks: payment.captured grants access and is idempotent", async () => {
    const { order, payId } = await paidOrder();
    const w = webhook("payment.captured", { payment: { entity: { id: payId, order_id: order.providerOrderId, amount: 1999, currency: "USD", status: "captured" } } });
    const r1 = await handleWebhook(repo, p, w.body, w.sig, "evt_cap");
    const r2 = await handleWebhook(repo, p, w.body, w.sig, "evt_cap");
    expect(r1).toEqual({ status: 200, result: "processed" });
    expect(r2).toEqual({ status: 200, result: "duplicate" });
    expect(await hasPremium(repo, user.id)).toBe(true);
    const tx = (await repo.listTransactions()).filter((t) => t.kind === "payment");
    expect(tx).toHaveLength(1);
    expect((await repo.metrics(brand.product.id)).revenueCents).toBe(1999);
  });

  it("webhook + checkout verify for the same payment do not double count", async () => {
    const { order, payId, sig } = await paidOrder();
    await verifyCheckout(repo, p, user.id, { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: sig });
    const w = webhook("order.paid", { payment: { entity: { id: payId, order_id: order.providerOrderId, amount: 1999, currency: "USD", status: "captured" } } });
    await handleWebhook(repo, p, w.body, w.sig, "evt_op");
    expect((await repo.listTransactions()).filter((t) => t.kind === "payment")).toHaveLength(1);
  });

  it("full refund revokes access; partial refund does not", async () => {
    const { order, payId, sig } = await paidOrder();
    await verifyCheckout(repo, p, user.id, { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: sig });
    const partial = webhook("refund.processed", { refund: { entity: { id: "rfnd_1", payment_id: payId, amount: 500 } }, payment: { entity: { id: payId, order_id: order.providerOrderId, amount: 1999, currency: "USD", status: "captured", amount_refunded: 500 } } });
    await handleWebhook(repo, p, partial.body, partial.sig, "evt_r1");
    expect(await hasPremium(repo, user.id)).toBe(true);
    const full = webhook("refund.processed", { refund: { entity: { id: "rfnd_2", payment_id: payId, amount: 1499 } }, payment: { entity: { id: payId, order_id: order.providerOrderId, amount: 1999, currency: "USD", status: "refunded", amount_refunded: 1999 } } });
    await handleWebhook(repo, p, full.body, full.sig, "evt_r2");
    expect(await hasPremium(repo, user.id)).toBe(false);
    expect((await repo.metrics(brand.product.id)).revenueCents).toBe(0);
  });

  it("chargeback revokes access; winning the dispute restores it", async () => {
    const { order, payId, sig } = await paidOrder();
    await verifyCheckout(repo, p, user.id, { razorpay_order_id: order.providerOrderId, razorpay_payment_id: payId, razorpay_signature: sig });
    const pay = { entity: { id: payId, order_id: order.providerOrderId, amount: 1999, currency: "USD", status: "captured" } };
    const c = webhook("payment.dispute.created", { dispute: { entity: { id: "disp_1", payment_id: payId, amount: 1999 } }, payment: pay });
    await handleWebhook(repo, p, c.body, c.sig, "evt_d1");
    expect(await hasPremium(repo, user.id)).toBe(false);
    const w = webhook("payment.dispute.won", { dispute: { entity: { id: "disp_1", payment_id: payId, amount: 1999 } }, payment: pay });
    await handleWebhook(repo, p, w.body, w.sig, "evt_d2");
    expect(await hasPremium(repo, user.id)).toBe(true);
  });

  it("sandbox provider uses the same signature scheme and is verifiable", async () => {
    const sp = new SandboxProvider();
    const res = await createCheckoutOrder(repo, sp, user);
    if (res.alreadyOwned) throw new Error();
    const r = SandboxProvider.simulateCheckout(res.order.providerOrderId, 1999, "USD", "success");
    await verifyCheckout(repo, sp, user.id, r);
    expect(await hasPremium(repo, user.id)).toBe(true);
    const body = "{}";
    expect(sp.verifyWebhookSignature(body, hmac(SANDBOX_WEBHOOK_SECRET, body))).toBe(true);
  });
});
