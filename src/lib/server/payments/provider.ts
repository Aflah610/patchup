import { randomBytes } from "node:crypto";
import { env, isProduction, paymentsMode, razorpayConfigured } from "@/lib/env";
import { hmacHex, safeEqualHex } from "../crypto";

export type ProviderPayment = {
  id: string;
  orderId: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  amountCents: number;
  currency: string;
};

export interface PaymentProvider {
  name: "razorpay" | "sandbox";
  publicKeyId: string;
  createOrder(input: { amountCents: number; currency: string; receipt: string; notes: Record<string, string> }): Promise<{ id: string }>;
  fetchPayment(paymentId: string): Promise<ProviderPayment>;
  capturePayment(paymentId: string, amountCents: number, currency: string): Promise<ProviderPayment>;
  verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
}

/* ------------------------------------------------------------------ */
/* Razorpay                                                            */
/* ------------------------------------------------------------------ */

export class RazorpayProvider implements PaymentProvider {
  name = "razorpay" as const;
  constructor(
    public publicKeyId: string,
    private keySecret: string,
    private webhookSecret: string,
    private fetchImpl: typeof fetch = fetch,
  ) {}

  private async api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const res = await this.fetchImpl(`https://api.razorpay.com/v1${path}`, {
      method: init?.method ?? "GET",
      headers: {
        Authorization: "Basic " + Buffer.from(`${this.publicKeyId}:${this.keySecret}`).toString("base64"),
        "Content-Type": "application/json",
      },
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    if (!res.ok) {
      // Never log secrets or full bodies; status is enough for diagnosis.
      throw new Error(`Razorpay API ${path} failed with status ${res.status}`);
    }
    return (await res.json()) as T;
  }

  async createOrder(input: { amountCents: number; currency: string; receipt: string; notes: Record<string, string> }) {
    const o = await this.api<{ id: string }>("/orders", {
      method: "POST",
      body: { amount: input.amountCents, currency: input.currency, receipt: input.receipt, notes: input.notes },
    });
    return { id: o.id };
  }

  private mapPayment(p: { id: string; order_id: string; status: string; amount: number; currency: string }): ProviderPayment {
    return { id: p.id, orderId: p.order_id, status: p.status as ProviderPayment["status"], amountCents: p.amount, currency: p.currency };
  }

  async fetchPayment(paymentId: string) {
    return this.mapPayment(await this.api(`/payments/${encodeURIComponent(paymentId)}`));
  }

  async capturePayment(paymentId: string, amountCents: number, currency: string) {
    return this.mapPayment(
      await this.api(`/payments/${encodeURIComponent(paymentId)}/capture`, { method: "POST", body: { amount: amountCents, currency } }),
    );
  }

  verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
    return safeEqualHex(signature, hmacHex(this.keySecret, `${orderId}|${paymentId}`));
  }

  verifyWebhookSignature(rawBody: string, signature: string) {
    if (!this.webhookSecret) return false;
    return safeEqualHex(signature, hmacHex(this.webhookSecret, rawBody));
  }
}

/* ------------------------------------------------------------------ */
/* Sandbox: local, credential-free simulation. Disabled in production. */
/* Uses the same signature scheme so the verification path is real.    */
/* ------------------------------------------------------------------ */

const SANDBOX_SECRET = "sandbox-key-secret";
export const SANDBOX_WEBHOOK_SECRET = "sandbox-webhook-secret";

const sandboxPayments = new Map<string, ProviderPayment>();

export class SandboxProvider implements PaymentProvider {
  name = "sandbox" as const;
  publicKeyId = "rzp_sandbox_local";

  async createOrder() {
    return { id: `order_sbx_${randomBytes(8).toString("hex")}` };
  }
  async fetchPayment(paymentId: string) {
    const p = sandboxPayments.get(paymentId);
    if (!p) throw new Error("Unknown sandbox payment");
    return p;
  }
  async capturePayment(paymentId: string) {
    const p = await this.fetchPayment(paymentId);
    p.status = "captured";
    return p;
  }
  verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
    return safeEqualHex(signature, hmacHex(SANDBOX_SECRET, `${orderId}|${paymentId}`));
  }
  verifyWebhookSignature(rawBody: string, signature: string) {
    return safeEqualHex(signature, hmacHex(SANDBOX_WEBHOOK_SECRET, rawBody));
  }

  /** Simulates the customer completing checkout. Returns what Razorpay Checkout would hand back. */
  static simulateCheckout(orderId: string, amountCents: number, currency: string, outcome: "success" | "failure") {
    const paymentId = `pay_sbx_${randomBytes(8).toString("hex")}`;
    sandboxPayments.set(paymentId, {
      id: paymentId, orderId, amountCents, currency, status: outcome === "success" ? "authorized" : "failed",
    });
    return { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: hmacHex(SANDBOX_SECRET, `${orderId}|${paymentId}`) };
  }
}

/** Razorpay-style provider for Razorpay checkout/verify (or the sandbox when no provider is configured). */
export function paymentProvider(): PaymentProvider {
  if (paymentsMode === "razorpay") {
    return new RazorpayProvider(env.razorpayKeyId, env.razorpayKeySecret, env.razorpayWebhookSecret);
  }
  if (paymentsMode === "dodo") throw new Error("Checkout is handled by Dodo Payments");
  if (isProduction && !env.allowSandboxInProduction) throw new Error("Payments are not configured");
  return new SandboxProvider();
}

/** Provider for the Razorpay webhook: Razorpay whenever it is configured, even if Dodo takes new checkouts. */
export function razorpayWebhookProvider(): PaymentProvider {
  if (razorpayConfigured) return new RazorpayProvider(env.razorpayKeyId, env.razorpayKeySecret, env.razorpayWebhookSecret);
  if (isProduction && !env.allowSandboxInProduction) throw new Error("Payments are not configured");
  return new SandboxProvider();
}
