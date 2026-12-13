"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { useAppState } from "@/lib/client/store";
import { IconJourney, IconMe, IconPause, IconSupport, IconToday } from "@/components/ui/icons";
import { Spinner } from "@/components/ui";
import { useSession } from "./Providers";

/** Pages an unpaid user may open. */
export const OPEN_UNPAID = ["/unlock", "/me"];

const tabs = [
  { href: "/today", label: "Today", Icon: IconToday },
  { href: "/journey", label: "Journey", Icon: IconJourney },
  { href: "/support", label: "Support", Icon: IconSupport },
  { href: "/me", label: "Me", Icon: IconMe },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { me, loading, error } = useSession();
  const onboarded = useAppState((s) => !!s.prefs.onboarded);
  const pathname = usePathname();
  const router = useRouter();
  const immersive = /^\/journey\/\d+/.test(pathname) || pathname.startsWith("/support/night");

  // Everything needs the one-time payment. Unpaid users can only reach the
  // checkout and their account page (sign in, export, delete).
  const paywalled = !!me?.user && onboarded && !me.premium && !OPEN_UNPAID.some((p) => pathname === p || pathname.startsWith(p + "/"));

  useEffect(() => {
    if (loading) return;
    if (!me?.user) router.replace("/onboarding");
    else if (!onboarded) router.replace("/onboarding");
    else if (paywalled) router.replace("/unlock");
  }, [loading, me, onboarded, paywalled, router]);

  if (loading || !me?.user || !onboarded || paywalled) {
    return (
      <div className="relative z-10 grid min-h-dvh place-items-center">
        {error ? (
          <div className="px-6 text-center">
            <p className="text-muted">We couldn&apos;t reach {brand.shortName}. Check your connection.</p>
            {me?.premium && <Link href="/pause" className="mt-4 inline-block font-semibold text-accent underline underline-offset-4">Open Emergency Pause (works offline)</Link>}
          </div>
        ) : (
          <Spinner label="Opening your space" />
        )}
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
        Skip to content
      </a>
      <main id="main" className={clsx("flex-1 px-5", immersive ? "pb-10" : "pb-28")}>
        {children}
      </main>
      {!immersive && (
        <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-bg">
          <ul className="mx-auto grid max-w-[480px] grid-cols-[repeat(4,1fr)_auto] items-stretch">
            {tabs.map(({ href, label, Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[11.5px] tracking-[0.02em] transition-colors",
                      active ? "font-bold text-text" : "font-medium text-faint hover:text-text",
                    )}
                  >
                    <span aria-hidden className={clsx("absolute inset-x-4 top-0 h-[3px] transition-opacity", active ? "bg-marigold opacity-100" : "opacity-0")} />
                    <Icon size={20} />
                    {label}
                  </Link>
                </li>
              );
            })}
            <li className="border-l border-line">
              <Link href="/pause" className="flex h-full min-h-[3.75rem] flex-col items-center justify-center gap-1 px-4 text-[11.5px] font-bold tracking-[0.02em] text-rose">
                <IconPause size={20} />
                Pause
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
