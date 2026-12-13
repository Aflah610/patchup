import { brand } from "@/config/brand";
import { LOCAL_PRICES } from "@/config/prices";
import { dodoConfigured, env, razorpayConfigured } from "@/lib/env";

export type CheckoutPrice = { amountCents: number; currency: string; label: string };
export type CheckoutPlan = { provider: "razorpay" | "dodo" | "sandbox"; price: CheckoutPrice; country: string | null };

export const USD_PRICE: CheckoutPrice = { amountCents: brand.product.priceCents, currency: "USD", label: brand.product.priceLabel };
export const INR_PRICE: CheckoutPrice = { amountCents: brand.product.inr.amountPaise, currency: "INR", label: brand.product.inr.priceLabel };

/** The price a buyer in this country sees and Dodo charges (USD 19.99 when not listed). */
export function localPrice(country: string | null): CheckoutPrice {
  const lp = country ? LOCAL_PRICES[country] : undefined;
  return lp ? { amountCents: lp.minor, currency: lp.currency, label: lp.label } : USD_PRICE;
}

/** Buyer country from the hosting edge (Vercel sets x-vercel-ip-country). Null when unknown. */
export function buyerCountry(h: Headers): string | null {
  const c = (h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

/**
 * Who takes the payment:
 *  - Dodo Payments (merchant of record) for every country when configured, at the local price
 *    from LOCAL_PRICES. Dodo's product carries matching country price overrides.
 *  - Razorpay (India in INR, otherwise USD) when it is preferred or Dodo isn't configured.
 *  - PAYMENTS_PROVIDER=razorpay|dodo forces one provider for every country.
 */
export function checkoutPlan(country: string | null, cfg = { razorpay: razorpayConfigured, dodo: dodoConfigured, force: env.preferredPaymentProvider }): CheckoutPlan {
  const india = country === "IN";
  const pick = (provider: "razorpay" | "dodo"): CheckoutPlan => ({
    provider,
    price: provider === "dodo" ? localPrice(country) : india ? INR_PRICE : USD_PRICE,
    country,
  });
  if (cfg.force === "razorpay" && cfg.razorpay) return pick("razorpay");
  if (cfg.force === "dodo" && cfg.dodo) return pick("dodo");
  if (india && cfg.razorpay) return pick("razorpay");
  if (cfg.dodo) return pick("dodo");
  if (cfg.razorpay) return pick("razorpay");
  return { provider: "sandbox", price: localPrice(country), country };
}
