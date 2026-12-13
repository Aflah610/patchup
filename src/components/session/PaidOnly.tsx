"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/components/layout/Providers";
import { Spinner } from "@/components/ui";

/** Renders children only for buyers; everyone else is sent to checkout. */
export function PaidOnly({ children }: { children: ReactNode }) {
  const { me, loading } = useSession();
  const router = useRouter();
  const paid = !!me?.premium;
  useEffect(() => {
    if (!loading && !paid) router.replace("/unlock");
  }, [loading, paid, router]);
  if (!paid) return <div className="relative z-10 grid min-h-dvh place-items-center"><Spinner label="Opening your space" /></div>;
  return <>{children}</>;
}
