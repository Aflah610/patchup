import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Art";

export function StaticPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <div className="relative z-10 mx-auto max-w-2xl px-5 pb-16">
      <header className="flex min-h-16 items-center justify-between">
        <Link href="/" aria-label="Home"><Logo className="size-8" /></Link>
        <Link href="/pause" className="text-[14px] font-semibold text-rose">Emergency Pause</Link>
      </header>
      <h1 className="mt-6 font-display text-[2.4rem] leading-tight">{title}</h1>
      {updated && <p className="mt-2 text-[13px] text-faint">Last updated {updated}</p>}
      <div className="mt-6 space-y-4 text-[15.5px] leading-[1.75] text-text/90 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_a]:underline">{children}</div>
    </div>
  );
}
