"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";

export type GameProps = { day: number | null; onComplete: () => void };

export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("card overflow-hidden", !/(^| )p-0( |$)/.test(className ?? "") && "p-5", className)}>{children}</div>;
}

export function DoneBar({ label = "Continue", onClick, disabled, note }: { label?: string; onClick: () => void; disabled?: boolean; note?: string }) {
  return (
    <div className="space-y-2 pt-2">
      {note && <p className="text-center text-[13px] text-faint">{note}</p>}
      <Button size="lg" block onClick={onClick} disabled={disabled}>
        {label}
      </Button>
    </div>
  );
}


export const lensStyle = {
  "often-helpful": { label: "Often helpful", cls: "bg-sage/15 text-sage border-sage/30" },
  "understandable-cost": { label: "Understandable, with a cost", cls: "bg-rose/10 text-rose border-rose/30" },
  depends: { label: "It depends", cls: "bg-champagne/10 text-champagne border-champagne/30" },
} as const;
