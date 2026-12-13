import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@/config/brand";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <StaticPage title="Contact us">
      <p>{brand.name} is made by {brand.company}, based in India.</p>
      <h2>Support, billing and refunds</h2>
      <p>Email <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>. We reply within two business days. For refunds, see our <Link href="/refunds">refund policy</Link>.</p>
      <h2>Privacy requests</h2>
      <p>You can export or delete your data yourself in Me › Account. For anything else about your data, email the same address with &ldquo;Privacy&rdquo; in the subject line.</p>
      <p>{brand.shortName} is a self-help product, not an emergency service. If you are in danger, call your local emergency number.</p>
    </StaticPage>
  );
}
