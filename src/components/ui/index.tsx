"use client";

import clsx from "clsx";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { IconBack, IconRefresh } from "./icons";

type BtnVariant = "primary" | "secondary" | "ghost" | "quiet" | "danger";

const btnBase =
  "inline-flex select-none items-center justify-center gap-2 rounded-[8px] font-semibold tracking-[-0.005em] transition-[transform,background,color,opacity,box-shadow] duration-150 ease-[var(--ease-soft)] active:translate-y-[2px] active:shadow-none disabled:pointer-events-none disabled:opacity-45";
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-accent text-accent-ink border border-forest shadow-[0_3px_0_0_var(--marigold)] hover:brightness-110",
  secondary: "bg-surface text-text border border-line-strong shadow-[0_2px_0_0_var(--line-strong)] hover:bg-surface-2",
  ghost: "text-text underline-offset-4 hover:underline",
  quiet: "text-muted hover:text-text",
  danger: "bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25",
};
const btnSizes = { md: "min-h-12 px-6 text-[15px]", lg: "min-h-14 px-7 text-base", sm: "min-h-10 px-4 text-sm" };

export function Button({
  variant = "primary",
  size = "md",
  className,
  block,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: keyof typeof btnSizes; block?: boolean }) {
  return <button {...p} className={clsx(btnBase, btnVariants[variant], btnSizes[size], block && "w-full", className)} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  block,
  className,
  children,
  ...rest
}: { href: string; variant?: BtnVariant; size?: keyof typeof btnSizes; block?: boolean; className?: string; children: ReactNode; "aria-label"?: string }) {
  return (
    <Link href={href} {...rest} className={clsx(btnBase, btnVariants[variant], btnSizes[size], block && "w-full", className)}>
      {children}
    </Link>
  );
}

export function Card({ className, children, as: As = "div", ...rest }: { className?: string; children: ReactNode; as?: "div" | "section" | "article" | "li" } & Record<string, unknown>) {
  return (
    <As className={clsx("card p-5", className)} {...rest}>
      {children}
    </As>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={clsx("text-[11px] font-bold uppercase tracking-[0.2em] text-sage", className)}>{children}</p>;
}

export function Title({ children, className, as: As = "h1" }: { children: ReactNode; className?: string; as?: "h1" | "h2" | "h3" }) {
  return <As className={clsx("font-display text-[2.1rem] leading-[1.05] text-text", className)}>{children}</As>;
}

export function Chip({
  selected,
  onClick,
  children,
  className,
  ...rest
}: { selected?: boolean; onClick?: () => void; children: ReactNode; className?: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      {...rest}
      className={clsx(
        "min-h-11 rounded-[6px] border px-3.5 text-[14px] font-medium transition-all duration-200",
        selected ? "border-forest bg-marigold text-marigold-ink" : "border-line bg-surface text-muted hover:text-text hover:border-line-strong",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function OptionCard({
  selected,
  onClick,
  title,
  detail,
  icon,
  role = "checkbox",
}: { selected?: boolean; onClick: () => void; title: string; detail?: string; icon?: ReactNode; role?: "checkbox" | "radio" }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={!!selected}
      onClick={onClick}
      className={clsx(
        "flex w-full items-start gap-3 rounded-md border p-4 text-left transition-all duration-200",
        selected ? "border-accent bg-accent/10" : "border-line bg-surface hover:border-line-strong",
      )}
    >
      {icon && <span className="mt-0.5 text-accent">{icon}</span>}
      <span className="flex-1">
        <span className="block text-[15px] font-semibold text-text">{title}</span>
        {detail && <span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{detail}</span>}
      </span>
      <span
        aria-hidden
        className={clsx(
          "mt-1 grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
          selected ? "border-accent bg-accent" : "border-line-strong",
        )}
      >
        {selected && <span className="size-2 rounded-full bg-accent-ink" />}
      </span>
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
  id,
}: { label: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-muted">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12.5px] text-faint">{hint}</p>}
    </div>
  );
}

export const inputCls =
  "w-full rounded-md border border-line bg-surface-2 px-4 py-3 text-text placeholder:text-faint focus:border-accent focus:outline-none transition-colors";

export function TopBar({ back, title, right }: { back?: string | (() => void); title?: string; right?: ReactNode }) {
  return (
    <div className="sticky top-0 z-20 -mx-5 mb-2 flex min-h-14 items-center gap-2 bg-bg/80 px-3">
      {back &&
        (typeof back === "string" ? (
          <Link href={back} aria-label="Back" className="grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text">
            <IconBack />
          </Link>
        ) : (
          <button type="button" onClick={back} aria-label="Back" className="grid size-11 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text">
            <IconBack />
          </button>
        ))}
      {title && <p className="flex-1 truncate text-[15px] font-semibold text-text">{title}</p>}
      {!title && <span className="flex-1" />}
      {right}
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-10 text-muted">
      <span className="size-5 animate-spin rounded-full border-2 border-line-strong border-t-accent" />
      <span className="text-sm">{label}…</span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("animate-pulse rounded-md bg-surface-2", className)} />;
}

export function EmptyState({ title, body, action, art }: { title: string; body: string; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {art ?? (
        <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden className="mb-4 text-lavender">
          <circle cx="44" cy="44" r="30" fill="currentColor" opacity=".08" />
          <circle cx="44" cy="44" r="18" fill="currentColor" opacity=".12" />
          <path d="M34 48c4 5 16 5 20 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="37" cy="39" r="2" fill="currentColor" />
          <circle cx="51" cy="39" r="2" fill="currentColor" />
        </svg>
      )}
      <p className="font-display text-xl text-text">{title}</p>
      <p className="mt-1.5 max-w-xs text-[14.5px] leading-relaxed text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-center gap-3 p-6 text-center">
      <p className="text-[15px] text-text">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <IconRefresh size={18} /> Try again
        </Button>
      )}
    </div>
  );
}

export function ProgressDots({ total, current, label }: { total: number; current: number; label?: string }) {
  return (
    <div className="flex items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current + 1} aria-label={label ?? "Progress"}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={clsx("h-1 transition-all duration-500", i < current ? "w-5 bg-accent/60" : i === current ? "w-8 bg-accent" : "w-5 bg-line-strong")}
        />
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-surface-3")}
    >
      <span className={clsx("absolute top-1 size-5 rounded-full bg-text shadow transition-all", checked ? "left-6 bg-accent-ink" : "left-1")} />
    </button>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "safe" }) {
  return (
    <div
      className={clsx(
        "rounded-md border px-4 py-3 text-[13.5px] leading-relaxed",
        tone === "warn" && "border-champagne/30 bg-champagne/10 text-text",
        tone === "info" && "border-line bg-surface-2 text-muted",
        tone === "safe" && "border-sage/30 bg-sage/10 text-text",
      )}
    >
      {children}
    </div>
  );
}
