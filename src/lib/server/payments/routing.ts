import { brand } from "@/config/brand";
import { dodoConfigured, env, razorpayConfigured } from "@/lib/env";

export type CheckoutPrice = { amountCents: number; currency: "USD" | "INR"; label: string };
export type CheckoutPlan = { provider: "razorpay" | "dodo" | "sandbox"; price: CheckoutPrice; country: string | null };

export const USD_PRICE: CheckoutPrice = { amountCents: brand.product.priceCents, currency: "USD", label: brand.product.priceLabel };
export const INR_PRICE: CheckoutPrice = { amountCents: brand.product.inr.amountPaise, currency: "INR", label: brand.product.inr.priceLabel };

/** Buyer country from the hosting edge (Vercel sets x-vercel-ip-country). Null when unknown. */
export function buyerCountry(h: Headers): string | null {
  const c = (h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

/**
 * Who takes the payment:
 *  - India: Razorpay in INR (domestic cards, UPI, netbanking). Falls back to Dodo,
 *    whose product has an India price override of the same INR amount, so the label is INR too.
 *  - Everyone else: Dodo Payments in USD (merchant of record, international cards).
 *    Falls back to Razorpay in USD, which only works once Razorpay enables international cards.
 *  - PAYMENTS_PROVIDER=razorpay|dodo forces one provider for every country.
 */
export function checkoutPlan(country: string | null, cfg = { razorpay: razorpayConfigured, dodo: dodoConfigured, force: env.preferredPaymentProvider }): CheckoutPlan {
  const india = country === "IN";
  const pick = (provider: "razorpay" | "dodo"): CheckoutPlan => ({
    provider,
    price: india ? INR_PRICE : USD_PRICE,
    country,
  });
  if (cfg.force === "razorpay" && cfg.razorpay) return pick("razorpay");
  if (cfg.force === "dodo" && cfg.dodo) return pick("dodo");
  if (india && cfg.razorpay) return pick("razorpay");
  if (cfg.dodo) return pick("dodo");
  if (cfg.razorpay) return pick("razorpay");
  return { provider: "sandbox", price: india ? INR_PRICE : USD_PRICE, country };
}
