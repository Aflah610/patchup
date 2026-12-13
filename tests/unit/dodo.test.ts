import { randomUUID } from "node:crypto";
import { Webhook } from "standardwebhooks";
import { beforeEach, describe, expect, it } from "vitest";
import { brand } from "@/config/brand";
import { MemoryRepo } from "@/lib/server/repo/memory";
import { DodoClient, confirmDodoReturn, createDodoCheckout, handleDodoWebhook, type DodoPayment } from "@/lib/server/payments/dodo";
import { PaymentError, hasPremium } from "@/lib/server/payments/service";

const KEY = "whsec_" + Buffer.from("dodo-test-webhook-secret-32bytes!").toString("base64");
const user = { id: randomUUID(), email: "buyer@example.com", isAnonymous: false };

function fakeDodo(payments: Map<string, DodoPayment>, calls: { body?: Record<string, unknown> }[] = []) {
  let n = 0;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const u = new URL(url);
    if (u.pathname === "/checkouts") {
      calls.push({ body: JSON.parse(String(init.body)) });
      n++;
      return new Response(JSON.stringify({ session_id: `cks_${n}`, checkout_url: `https://checkout.dodopayments.com/session/cks_${n}` }));
    }
    const m = u.pathname.match(/^\/payments\/([^/]+)$/);
    if (m && payments.has(m[1])) return new Response(JSON.stringify(payments.get(m[1])));
    return new Response("{}", { status: 404 });
  }) as unknown as typeof fetch;
  return new DodoClient("sk_test", "pdt_test", "test_mode", fetchImpl);
}

function signed(type: string, data: object, id = `msg_${randomUUID()}`) {
  const body = JSON.stringify({ business_id: "bus_1", type, timestamp: new Date().toISOString(), data });
  const ts = new Date();
  const sig = new Webhook(KEY).sign(id, ts, body);
  return { body, headers: { "webhook-id": id, "webhook-timestamp": String(Math.floor(ts.getTime() / 1000)), "webhook-signature": sig } };
}

describe("dodo payments", () => {
  let repo: MemoryRepo;
  let payments: Map<string, DodoPayment>;
  let dodo: DodoClient;
  let calls: { body?: Record<string, unknown> }[];

  beforeEach(async () => {
    repo = new MemoryRepo();
    payments = new Map();
    calls = [];
    dodo = fakeDodo(payments, calls);
    await repo.upsertProfile({ id: user.id, email: user.email });
  });

  async function checkout() {
    const res = await createDodoCheckout(repo, dodo, user, "https://patchupme.com/");
    if (res.alreadyOwned) throw new Error("unexpected");
    const sessionId = res.checkoutUrl.split("/").pop()!;
    return { sessionId };
  }

  function pay(sessionId: string, over: Partial<DodoPayment> = {}) {
    const p: DodoPayment = { payment_id: `pay_${randomUUID().slice(0, 8)}`, status: "succeeded", total_amount: brand.product.priceCents, currency: "USD", checkout_session_id: sessionId, ...over };
    payments.set(p.payment_id, p);
    return p;
  }

  it("refuses anonymous buyers and creates a session with our product and return URL", async () => {
    await expect(createDodoCheckout(repo, dodo, { id: "x", email: null, isAnonymous: true }, "https://patchupme.com")).rejects.toBeInstanceOf(PaymentError);
    await checkout();
    expect(calls[0].body).toMatchObject({
      product_cart: [{ product_id: "pdt_test", quantity: 1 }],
      customer: { email: user.email },
      return_url: "https://patchupme.com/unlock?checkout=dodo",
    });
  });

  it("rejects webhooks with a bad signature", async () => {
    const { body, headers } = signed("payment.succeeded", {});
    const res = await handleDodoWebhook(repo, dodo, KEY, body.replace("bus_1", "bus_2"), headers);
    expect(res.status).toBe(400);
  });

  it("payment.succeeded grants access once, duplicates are harmless", async () => {
    const { sessionId } = await checkout();
    const p = pay(sessionId);
    const evt = signed("payment.succeeded", p);
    expect((await handleDodoWebhook(repo, dodo, KEY, evt.body, evt.headers)).result).toBe("processed");
    expect(await hasPremium(repo, user.id)).toBe(true);
    expect((await handleDodoWebhook(repo, dodo, KEY, evt.body, evt.headers)).result).toBe("duplicate");
  });

  it("accepts a total that includes sales tax, rejects an underpayment or an unverified other currency", async () => {
    const a = await checkout();
    const e1 = signed("payment.succeeded", pay(a.sessionId, { total_amount: 1 }));
    await handleDodoWebhook(repo, dodo, KEY, e1.body, e1.headers);
    expect(await hasPremium(repo, user.id)).toBe(false);
    const b = await checkout();
    const e2 = signed("payment.succeeded", pay(b.sessionId, { currency: "INR" }));
    await handleDodoWebhook(repo, dodo, KEY, e2.body, e2.headers);
    expect(await hasPremium(repo, user.id)).toBe(false);
    const c = await checkout();
    const e3 = signed("payment.succeeded", pay(c.sessionId, { total_amount: brand.product.priceCents + 180 }));
    await handleDodoWebhook(repo, dodo, KEY, e3.body, e3.headers);
    expect(await hasPremium(repo, user.id)).toBe(true);
  });

  it("accepts a local-currency charge (adaptive pricing) only when it carries this order's id", async () => {
    const a = await checkout();
    const other = signed("payment.succeeded", pay(a.sessionId, { currency: "INR", total_amount: 191978, metadata: { internal_order_id: "someone-elses-order" } }));
    await handleDodoWebhook(repo, dodo, KEY, other.body, other.headers);
    expect(await hasPremium(repo, user.id)).toBe(false);
    const order = await repo.getOrderByProviderId(a.sessionId);
    const ok = signed("payment.succeeded", pay(a.sessionId, { currency: "INR", total_amount: 191978, metadata: { internal_order_id: order!.id } }));
    await handleDodoWebhook(repo, dodo, KEY, ok.body, ok.headers);
    expect(await hasPremium(repo, user.id)).toBe(true);
  });

  it("accepts a lower USD country price (e.g. $5.99 in Pakistan) only when it carries this order's id", async () => {
    const a = await checkout();
    const stranger = signed("payment.succeeded", pay(a.sessionId, { total_amount: 599 }));
    await handleDodoWebhook(repo, dodo, KEY, stranger.body, stranger.headers);
    expect(await hasPremium(repo, user.id)).toBe(false);
    const order = await repo.getOrderByProviderId(a.sessionId);
    const ok = signed("payment.succeeded", pay(a.sessionId, { total_amount: 599, metadata: { internal_order_id: order!.id } }));
    await handleDodoWebhook(repo, dodo, KEY, ok.body, ok.headers);
    expect(await hasPremium(repo, user.id)).toBe(true);
  });

  it("return confirmation re-checks with Dodo and only for the buyer's own order", async () => {
    const { sessionId } = await checkout();
    const pending = pay(sessionId, { status: "processing" });
    await expect(confirmDodoReturn(repo, dodo, user.id, pending.payment_id)).rejects.toMatchObject({ code: "not_paid" });
    pending.status = "succeeded";
    await expect(confirmDodoReturn(repo, dodo, "someone-else", pending.payment_id)).rejects.toMatchObject({ code: "invalid" });
    await confirmDodoReturn(repo, dodo, user.id, pending.payment_id);
    expect(await hasPremium(repo, user.id)).toBe(true);
  });

  it("full refund and chargeback revoke access; a won dispute restores it", async () => {
    const { sessionId } = await checkout();
    const p = pay(sessionId);
    const ok = signed("payment.succeeded", p);
    await handleDodoWebhook(repo, dodo, KEY, ok.body, ok.headers);

    const partial = signed("refund.succeeded", { payment_id: p.payment_id, refund_id: "rfnd_1", amount: 500, is_partial: true });
    await handleDodoWebhook(repo, dodo, KEY, partial.body, partial.headers);
    expect(await hasPremium(repo, user.id)).toBe(true);

    const dispute = signed("dispute.opened", { payment_id: p.payment_id, dispute_id: "dsp_1", amount: "1999" });
    await handleDodoWebhook(repo, dodo, KEY, dispute.body, dispute.headers);
    expect(await hasPremium(repo, user.id)).toBe(false);

    const won = signed("dispute.won", { payment_id: p.payment_id, dispute_id: "dsp_1", amount: "1999" });
    await handleDodoWebhook(repo, dodo, KEY, won.body, won.headers);
    expect(await hasPremium(repo, user.id)).toBe(true);

    const full = signed("refund.succeeded", { payment_id: p.payment_id, refund_id: "rfnd_2", amount: 1999, is_partial: false });
    await handleDodoWebhook(repo, dodo, KEY, full.body, full.headers);
    expect(await hasPremium(repo, user.id)).toBe(false);
  });
});
