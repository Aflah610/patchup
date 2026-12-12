import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/StaticPage";
import { CrisisCard } from "@/components/session/Crisis";

export const metadata: Metadata = { title: "Safety and crisis support" };

export default function Safety() {
  return (
    <StaticPage title="Safety and crisis support">
      <CrisisCard />
      <h2>When to look for more support</h2>
      <p>Heartbreak is painful, and for most people it gradually becomes more bearable. It&apos;s a good idea to talk to a doctor or licensed mental-health professional if:</p>
      <ul>
        <li>you have thoughts of harming yourself or ending your life</li>
        <li>low mood, hopelessness or anxiety last more than two weeks or keep getting worse</li>
        <li>you can&apos;t sleep, eat or manage daily life</li>
        <li>you&apos;re using alcohol or other substances to cope</li>
      </ul>
      <p>To find a therapist in the US, you can ask your doctor, check your insurer&apos;s directory, or call the SAMHSA National Helpline at 1-800-662-4357 (free, confidential, 24/7).</p>
      <h2>If a relationship was abusive or controlling</h2>
      <p>If your ex-partner threatens you, follows you, monitors your phone or accounts, or turns up uninvited, that isn&apos;t a normal breakup. The National Domestic Violence Hotline (1-800-799-7233, text START to 88788, or thehotline.org) can help you make a safety plan. If you are in danger, call 911.</p>
      <p>If someone might check your phone, remember that Patchup appears in your browser history and on your home screen. You can use Emergency Pause without an account.</p>
      <h2>What Patchup is, and isn&apos;t</h2>
      <p>Patchup is a self-help tool for adults. It draws on established approaches such as CBT, ACT, DBT-informed distress tolerance and behavioural activation, but our interactive programme has not been clinically tested. It does not diagnose, treat or monitor any condition, and it can&apos;t respond to emergencies.</p>
    </StaticPage>
  );
}
