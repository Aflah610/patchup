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

  useEffect(() => {
    if (loading) return;
    if (!me?.user) router.replace("/onboarding");
    else if (!onboarded) router.replace("/onboarding");
  }, [loading, me, onboarded, router]);

  if (loading || !me?.user || !onboarded) {
    return (
      <div className="relative z-10 grid min-h-dvh place-items-center">
        {error ? (
          <div className="px-6 text-center">
            <p className="text-muted">We couldn&apos;t reach {brand.shortName}. Check your connection.</p>
            <Link href="/pause" className="mt-4 inline-block font-semibold text-accent underline underline-offset-4">Open Emergency Pause (works offline)</Link>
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
      <main id="main" className={clsx("flex-1 px-5", immersive ? "pb-10" : "pb-44")}>
        {children}
      </main>
      {!immersive && (
        <>
          <Link
            href="/pause"
            className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.6rem)] right-[max(1rem,calc(50vw-224px))] z-30 flex min-h-12 items-center gap-2 rounded-full border border-rose/40 bg-surface/95 px-4 text-[14px] font-semibold text-rose shadow-lg backdrop-blur-md"
          >
            <IconPause size={20} /> Pause
          </Link>
          <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/85 backdrop-blur-xl">
            <ul className="mx-auto grid max-w-[480px] grid-cols-4 px-2 pt-2">
              {tabs.map(({ href, label, Icon }) => {
                const active = pathname === href || pathname.startsWith(href + "/");
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={clsx(
                        "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11.5px] font-semibold transition-colors",
                        active ? "text-text" : "text-faint hover:text-muted",
                      )}
                    >
                      <span className={clsx("grid h-8 w-14 place-items-center rounded-full transition-all duration-300", active && "bg-accent/15 text-accent")}>
                        <Icon size={22} />
                      </span>
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}
