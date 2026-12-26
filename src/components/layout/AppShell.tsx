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

/** The cloth colour behind each area. Matches the "Grounds" in globals.css. */
export function groundFor(pathname: string) {
  const day = Number(pathname.match(/^\/journey\/(\d+)/)?.[1] ?? 0);
  if (day) return (["pink", "sky", "mint", "yellow"] as const)[Math.min(3, Math.floor((day - 1) / 7))];
  if (pathname.startsWith("/journey")) return "pink";
  if (/^\/support\/(wave|universe|night)/.test(pathname)) return "night";
  if (pathname.startsWith("/support/letters")) return "coral";
  if (pathname.startsWith("/support/garden")) return "mint";
  if (pathname.startsWith("/support")) return "sky";
  if (pathname.startsWith("/guide")) return "lilac";
  if (pathname.startsWith("/me")) return "lilac";
  if (pathname.startsWith("/unlock")) return "pink";
  return "yellow";
}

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
      <div data-ground={groundFor(pathname)} className="relative z-10 grid min-h-dvh place-items-center">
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
    <div data-ground={groundFor(pathname)} className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
        Skip to content
      </a>
      <main id="main" className={clsx("flex-1 px-5", immersive ? "pb-10" : "pb-28")}>
        {children}
      </main>
      {!immersive && (
        <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 rounded-t-[1.6rem] bg-nav">
          <ul className="mx-auto grid max-w-[480px] grid-cols-5 items-stretch px-2 pt-1.5">
            {tabs.map(({ href, label, Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={clsx("flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 text-[12px] font-semibold transition-colors", active ? "text-text" : "text-faint hover:text-text")}
                  >
                    <span className={clsx("grid h-8 w-12 place-items-center rounded-[0.8rem] transition-colors", active && "bg-marigold text-marigold-ink")}><Icon size={21} /></span>
                    {label}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/pause" className="flex min-h-[3.75rem] flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-rose">
                <span className="grid h-8 w-12 place-items-center rounded-[0.8rem] bg-[#f4442e] text-white"><IconPause size={21} /></span>
                Pause
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
