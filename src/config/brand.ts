/**
 * Working-brand configuration. The name, domain and handles have NOT been
 * legally cleared (trademark, domain, app-store, social). Every user-facing
 * brand string should come from here so the product can be renamed without
 * touching the rest of the codebase.
 */
export const brand = {
  company: "Stretford Labs",
  name: "Patch Up Yourself",
  shortName: "Patchup",
  tagline: "Not every patch-up needs two people.",
  secondaryTagline: "This time, choose yourself.",
  description:
    "A private, interactive 30-day self-help journey for the days after a breakup. Psychology-informed exercises, gentle mini-games and practical tools to help you steady yourself and rebuild your life.",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@example.com",
  product: {
    id: "patchup_complete",
    name: "Patchup Complete",
    priceCents: 1999,
    currency: "USD",
    priceLabel: "$19.99",
    /** Price for buyers in India, charged in INR through Razorpay. */
    inr: { amountPaise: 49900, priceLabel: "₹499" },
  },
  freeDays: 3,
  totalDays: 30,
} as const;

export type Brand = typeof brand;
