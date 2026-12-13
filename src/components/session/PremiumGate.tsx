"use client";

import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { usePriceLabel, useSession } from "@/components/layout/Providers";
import { ButtonLink, Notice } from "@/components/ui";
import { IconLock } from "@/components/ui/icons";

export function PremiumGate({ children, feature }: { children: ReactNode; feature: string }) {
  const { me } = useSession();
  const price = usePriceLabel(brand.product.priceLabel);
  if (me?.premium) return <>{children}</>;
  return (
    <div className="card mt-4 p-6">
      <span className="grid size-12 place-items-center rounded-full bg-accent/15 text-accent"><IconLock /></span>
      <h2 className="mt-4 font-display text-2xl">{feature} is part of {brand.product.name}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">A single {price} payment unlocks all 30 days and every tool. There&apos;s no subscription.</p>
      <ButtonLink href="/unlock" block className="mt-5">See what&apos;s included</ButtonLink>
      <div className="mt-4"><Notice>Emergency Pause, Ride the Wave, your journal, the boundary tracker and setback support are always free.</Notice></div>
    </div>
  );
}
