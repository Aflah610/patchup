import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/config/brand";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = { title: "Refunds and cancellation" };

export default function Refunds() {
  return (
    <StaticPage title="Refunds and cancellation" updated="December 2026 (draft, pending legal review)">
      <h2>What you&apos;re buying</h2>
      <p>{brand.product.name} is a one-time digital purchase ({brand.product.priceLabel} USD, or {brand.product.inr.priceLabel} in India) that unlocks days 4 to 30 and the premium tools in {brand.name}. It is not a subscription, so there is nothing to cancel and you will never be charged again.</p>
      <h2>Refunds</h2>
      <p>If {brand.shortName} isn&apos;t right for you, email <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a> within 14 days of your purchase with the email address you used, and we&apos;ll refund the full amount. You don&apos;t need to give a reason.</p>
      <p>Approved refunds go back to the original card or payment method through our payment provider (Razorpay in India, Dodo Payments elsewhere). Most banks show the refund within 5 to 10 business days.</p>
      <p>When a payment is refunded or reversed, access to paid content ends. Your free days, the safety tools and your own writing stay available, and you can still export or delete your data.</p>
      <h2>Failed or double payments</h2>
      <p>If you were charged but the app didn&apos;t unlock, or you were charged twice, email us and we&apos;ll fix it or refund the duplicate straight away.</p>
      <h2>Delivery</h2>
      <p>{brand.product.name} is delivered digitally and instantly in your account after payment. Nothing is shipped.</p>
      <p>See also our <Link href="/terms">Terms</Link> and <Link href="/contact">Contact</Link> page.</p>
    </StaticPage>
  );
}
