import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = { title: "Privacy notice" };

export default function Privacy() {
  return (
    <StaticPage title="Privacy notice" updated="December 2026 (draft, pending legal review)">
      <p><strong>Draft.</strong> This notice describes how the product is built. It must be reviewed by a lawyer (including for US state privacy laws, such as Washington&apos;s My Health My Data Act, and India&apos;s DPDP Act) before launch.</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your email address, or nothing if you use the app without an account.</li>
        <li><strong>Your journey:</strong> which days you&apos;ve completed, self-reported mood check-ins, boundary-tracker entries and your activity choices.</li>
        <li><strong>Private writing:</strong> journal entries, letters, reflections, goals and personal notes. These are encrypted with a key unique to you before they&apos;re stored.</li>
        <li><strong>Purchases:</strong> order and payment status from our payment providers, Razorpay or Dodo Payments. We never receive or store your full card number.</li>
      </ul>
      <h2>What we don&apos;t do</h2>
      <ul>
        <li>We don&apos;t sell or share your data for advertising.</li>
        <li>We don&apos;t put third-party trackers or analytics in the app, and never on journal or letter pages.</li>
        <li>We don&apos;t monitor anyone else, including your ex-partner.</li>
        <li>Our team has no routine access to your private writing. The admin tools can&apos;t display it.</li>
      </ul>
      <h2>Encryption, plainly</h2>
      <p>Private writing is encrypted on our servers (AES-256-GCM) using a per-user key, which is itself encrypted by a master key held separately from the database. This protects your writing if the database or a backup is exposed. It is <em>not</em> end-to-end encryption: our server decrypts entries to show them to you. That way you can recover your account if you forget your password.</p>
      <h2>Your controls</h2>
      <ul>
        <li><strong>Export:</strong> download everything we hold, decrypted, from Me › Account.</li>
        <li><strong>Delete:</strong> permanently delete your account. This also destroys your encryption key. We keep a minimal purchase record (amount, date, order ID) for tax and accounting.</li>
      </ul>
      <h2>Retention</h2>
      <p>We keep your data while your account exists. Encrypted backups roll off within 30 days of deletion, and they can&apos;t be read once your key is destroyed.</p>
      <h2>Contact</h2>
      <p>{brand.company} · {brand.supportEmail}</p>
    </StaticPage>
  );
}
