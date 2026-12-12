"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { useAppState } from "@/lib/client/store";

// The animation engine loads after first paint, and only on screens that animate.
const features = () => import("./motion-features").then((m) => m.default);

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useAppState((s) => s.prefs.reducedMotion === "on");
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion={reduced ? "always" : "user"}>{children}</MotionConfig>
    </LazyMotion>
  );
}
