"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { hydrateForUser, useAppState } from "@/lib/client/store";

export type Me = {
  user: { id: string; email: string | null; isAnonymous: boolean; isAdmin: boolean } | null;
  premium: boolean;
  /** Price for this buyer's region (INR in India, USD elsewhere). */
  price?: { label: string; currency: "USD" | "INR" };
  modes: { auth: "supabase" | "dev"; db: "postgres" | "memory"; payments: "razorpay" | "sandbox" };
};

type Ctx = { me: Me | null; loading: boolean; error: boolean; refresh: () => Promise<Me | null> };
const SessionCtx = createContext<Ctx>({ me: null, loading: true, error: false, refresh: async () => null });

export const useSession = () => useContext(SessionCtx);

export function Providers({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const theme = useAppState((s) => s.prefs.theme ?? "light");
  const reduced = useAppState((s) => s.prefs.reducedMotion ?? "system");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as Me;
      setMe(data);
      setError(false);
      if (data.user) await hydrateForUser(data.user.id);
      return data;
    } catch {
      setError(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const root = document.documentElement;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.dataset.theme = theme === "system" ? (mq.matches ? "dark" : "light") : theme;
    };
    apply();
    root.dataset.reducedMotion = reduced === "on" ? "on" : "";
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme, reduced]);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <SessionCtx.Provider value={{ me, loading, error, refresh }}>
      {children}
    </SessionCtx.Provider>
  );
}

/** The price label to show this buyer, e.g. "$19.99" or "₹499". */
export function usePriceLabel(fallback: string) {
  return useSession().me?.price?.label ?? fallback;
}
