import { describe, expect, it } from "vitest";
import { INR_PRICE, USD_PRICE, buyerCountry, checkoutPlan, localPrice } from "@/lib/server/payments/routing";

const both = { razorpay: true, dodo: true, force: "" };

describe("checkout routing", () => {
  it("India pays Razorpay in INR, everyone else pays Dodo in USD", () => {
    expect(checkoutPlan("IN", both)).toMatchObject({ provider: "razorpay", price: INR_PRICE });
    for (const c of ["US", "BR", null]) expect(checkoutPlan(c, both)).toMatchObject({ provider: "dodo", price: localPrice(c) });
    expect(checkoutPlan("US", both).price).toEqual(USD_PRICE);
  });
  it("falls back when only one provider is configured", () => {
    expect(checkoutPlan("IN", { razorpay: false, dodo: true, force: "" })).toMatchObject({ provider: "dodo", price: INR_PRICE });
    expect(checkoutPlan("US", { razorpay: true, dodo: false, force: "" })).toMatchObject({ provider: "razorpay", price: USD_PRICE });
    expect(checkoutPlan("US", { razorpay: false, dodo: false, force: "" }).provider).toBe("sandbox");
  });
  it("PAYMENTS_PROVIDER forces one provider", () => {
    expect(checkoutPlan("IN", { ...both, force: "dodo" }).provider).toBe("dodo");
    expect(checkoutPlan("US", { ...both, force: "razorpay" })).toMatchObject({ provider: "razorpay", price: USD_PRICE });
  });
  it("reads the country header defensively", () => {
    expect(buyerCountry(new Headers({ "x-vercel-ip-country": "in" }))).toBe("IN");
    expect(buyerCountry(new Headers({ "x-vercel-ip-country": "<script>" }))).toBeNull();
    expect(buyerCountry(new Headers())).toBeNull();
  });
});

import { MemoryRepo } from "@/lib/server/repo/memory";
import { SandboxProvider } from "@/lib/server/payments/provider";
import { createCheckoutOrder } from "@/lib/server/payments/service";

describe("local prices", () => {
  it("charges listed countries in their own currency on Dodo and USD elsewhere", () => {
    const dodo = { razorpay: false, dodo: true, force: "" };
    expect(checkoutPlan("GB", dodo).price).toMatchObject({ currency: "GBP", label: "£15.99" });
    expect(checkoutPlan("DE", dodo).price).toMatchObject({ currency: "EUR", label: "€18.99" });
    expect(checkoutPlan("AE", dodo).price).toMatchObject({ currency: "AED" });
    expect(checkoutPlan("NG", dodo).price).toMatchObject({ currency: "NGN" });
    expect(checkoutPlan("IN", dodo).price).toEqual(INR_PRICE);
    expect(checkoutPlan("ZZ", dodo).price).toEqual(USD_PRICE);
    expect(checkoutPlan(null, dodo).price).toEqual(USD_PRICE);
  });
  it("Razorpay only ever charges INR or USD", () => {
    const rzp = { razorpay: true, dodo: false, force: "" };
    expect(checkoutPlan("GB", rzp).price).toEqual(USD_PRICE);
    expect(checkoutPlan("IN", rzp).price).toEqual(INR_PRICE);
  });
});

describe("INR orders", () => {
  it("creates the order in INR and doesn't reuse an open USD order", async () => {
    const repo = new MemoryRepo();
    const user = { id: "u-in", email: "in@example.com", isAnonymous: false };
    await repo.upsertProfile({ id: user.id, email: user.email });
    const usd = await createCheckoutOrder(repo, new SandboxProvider(), user, USD_PRICE);
    const inr = await createCheckoutOrder(repo, new SandboxProvider(), user, INR_PRICE);
    if (usd.alreadyOwned || inr.alreadyOwned) throw new Error("unexpected");
    expect(inr.order).toMatchObject({ amountCents: 49900, currency: "INR" });
    expect(inr.order.id).not.toBe(usd.order.id);
  });
});
