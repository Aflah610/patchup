import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/config/brand";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <StaticPage title="Terms of use" updated="December 2026 (draft, pending legal review)">
      <p><strong>Draft for legal review.</strong></p>
      <h2>Who it&apos;s for</h2>
      <p>{brand.name} is for adults aged 18 and over.</p>
      <h2>Not medical care</h2>
      <p>{brand.name} offers general self-help information and exercises. It is not therapy, medical advice, diagnosis or treatment, and it isn&apos;t an emergency service. If you are in crisis, call or text 988 (US) or call 911.</p>
      <h2>Purchases</h2>
      <p>{brand.product.name} is a one-time purchase of {brand.product.priceLabel} USD, or the local price shown for your country (for example {brand.product.inr.priceLabel} in India). It isn&apos;t a subscription and doesn&apos;t renew. Payments are processed by Dodo Payments, which acts as the merchant of record for the sale and handles any sales tax. The listed price already includes tax. If a payment is refunded or reversed, access to paid content ends. Refunds are available within 14 days of purchase. See the <Link href="/refunds">refund policy</Link>.</p>
      <h2>Acceptable use</h2>
      <p>Don&apos;t use {brand.shortName} to harass, monitor or contact another person against their wishes.</p>
    </StaticPage>
  );
}
