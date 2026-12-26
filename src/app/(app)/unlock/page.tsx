"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { Pip } from "@/components/layout/Art";
import { Quilt } from "@/components/layout/Quilt";
import { useSession } from "@/components/layout/Providers";
import { Button, ButtonLink, Notice, Title, TopBar } from "@/components/ui";
import { IconCheck } from "@/components/ui/icons";
import { api } from "@/lib/client/actions";

type Order = { alreadyOwned: boolean; checkoutUrl?: string; provider?: "razorpay" | "sandbox" | "dodo"; keyId?: string; orderId?: string; amount?: number; currency?: string; name?: string; description?: string; email?: string };
type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } } }

function loadCheckout() {
  return new Promise<void>((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res();
    s.onerror = () => rej(new Error("Couldn't load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

const included = ["All 30 days of the journey", "All eight mini-game systems", "Night Comfort", "The Unsent Post Office and future-self letters", "Guided journaling prompts", "Little Garden, Your Universe and A Room of My Own"];

export default function UnlockPage() {
  const { me, refresh } = useSession();
  const [state, setState] = useState<"idle" | "busy" | "sandbox" | "done" | "pending">("idle");
  const [order, setOrder] = useState<Order | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const needsAccount = !me?.user || me.user.isAnonymous;
  const priceLabel = me?.price?.label ?? brand.product.priceLabel;
  const priceCurrency = me?.price?.currency ?? brand.product.currency;
  const returned = useRef(false);

  // Back from Dodo hosted checkout: confirm on the server (it re-checks with Dodo), then fall back to waiting for the webhook.
  useEffect(() => {
    if (returned.current) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get("checkout") !== "dodo") return;
    returned.current = true;
    window.history.replaceState(null, "", "/unlock");
    const paymentId = q.get("payment_id");
    const status = q.get("status");
    if (!paymentId || (status && status !== "succeeded")) {
      if (status && status !== "succeeded") setErr("The payment didn't go through. You haven't been charged. Please try again or use another card.");
      return;
    }
    setState("busy");
    void (async () => {
      for (let i = 0; i < 5; i++) {
        try {
          await api("/api/checkout/dodo/confirm", { body: { paymentId } });
          await refresh();
          setState("done");
          return;
        } catch {
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
      const fresh = await refresh();
      if (fresh?.premium) { setState("done"); return; }
      setState("pending");
    })();
  }, [refresh]);

  async function verify(r: RzpResponse) {
    try {
      await api("/api/checkout/verify", { body: r });
      await refresh();
      setState("done");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "We couldn't confirm the payment yet.");
      setState("pending");
    }
  }

  async function buy() {
    setErr(null);
    setState("busy");
    try {
      const o = await api<Order>("/api/checkout/order", { body: {} });
      if (o.alreadyOwned) { await refresh(); setState("done"); return; }
      if (o.provider === "dodo" && o.checkoutUrl) { window.location.assign(o.checkoutUrl); return; }
      setOrder(o);
      if (o.provider === "sandbox") { setState("sandbox"); return; }
      await loadCheckout();
      const rzp = new window.Razorpay!({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, name: o.name, description: o.description,
        prefill: { email: o.email }, theme: { color: "#2a47e8" },
        handler: (r: RzpResponse) => void verify(r),
        modal: { ondismiss: () => setState("idle") },
      });
      rzp.on("payment.failed", () => { setErr("The payment didn't go through. You haven't been charged. Please try again or use another card."); setState("idle"); });
      rzp.open();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't start checkout.");
      setState("idle");
    }
  }

  async function simulate(outcome: "success" | "failure") {
    if (!order?.orderId) return;
    const r = await api<RzpResponse>("/api/checkout/sandbox", { body: { orderId: order.orderId, outcome } });
    await verify(r);
  }

  if (me?.premium || state === "done") {
    return (
      <div className="pt-2">
        <TopBar back="/today" />
        <div className="card mt-4 p-6 text-center">
          <Pip className="mx-auto size-32" />
          <Title className="mt-4">All 30 days are yours</Title>
          <p className="mt-2 text-muted">Thank you. This was a one-time purchase, so there&apos;s nothing to cancel and nothing will renew.</p>
          <ButtonLink href="/today" block className="mt-6">Continue your journey</ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-2">
      <TopBar back="/today" />
      <Title>{brand.product.name}</Title>
      <p className="text-[15.5px] leading-relaxed text-muted">One payment unlocks the full 30-day programme and every tool. No subscription. No auto-renewal.</p>
      <Quilt done={Array.from({ length: 30 }, (_, i) => i + 1)} className="w-56" />
      <ul className="card space-y-3 p-5">
        {included.map((i) => <li key={i} className="flex gap-3 text-[15px]"><span className="text-sage"><IconCheck size={20} /></span>{i}</li>)}
      </ul>
      <div className="card p-5">
        <p className="font-display text-[3.4rem] leading-none">{priceLabel} <span className="font-sans text-[15px] text-muted">{priceCurrency}, one time</span></p>
        <p className="mt-3 text-[13.5px] text-muted">The price includes any taxes, so you pay exactly what you see. Payments are processed securely by our payment partners. We never see or store your card number. Full refund within 14 days, see our <Link href="/refunds" className="underline">refund policy</Link>.</p>
        {needsAccount ? (
          <div className="mt-4 space-y-3">
            <Notice tone="warn">Please add an email to your account first, so your purchase is safely linked to you and can be restored.</Notice>
            <ButtonLink href="/me/account" block>Add my email</ButtonLink>
          </div>
        ) : (
          <Button size="lg" block className="mt-4" disabled={state === "busy"} onClick={buy}>{state === "busy" ? "Opening checkout…" : `Pay ${priceLabel}`}</Button>
        )}
        {err && <p role="alert" className="mt-3 text-[14px] text-danger">{err}</p>}
        {state === "pending" && <p className="mt-2 text-[13px] text-muted">If you were charged, access unlocks automatically once the payment is confirmed. <Link href="/contact" className="underline">Contact support</Link> if it doesn&apos;t within an hour.</p>}
      </div>
      {state === "sandbox" && (
        <div className="space-y-3 rounded-lg border-2 border-dashed border-champagne/50 p-5">
          <p className="font-semibold">Sandbox checkout (no real payment)</p>
          <p className="text-[13.5px] text-muted">Razorpay keys aren&apos;t configured, so this simulates the checkout. It still runs the real server-side signature check and verification.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => simulate("success")}>Simulate success</Button>
            <Button variant="secondary" onClick={() => simulate("failure")}>Simulate failure</Button>
          </div>
        </div>
      )}
      <p className="text-center text-[13px] text-faint">One payment, no subscription. Ask for a refund within 14 days if it isn&apos;t right for you.</p>
    </div>
  );
}
