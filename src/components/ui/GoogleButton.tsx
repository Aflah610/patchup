"use client";

import clsx from "clsx";

/** Full-page redirect to start Google sign-in. `before` runs first (e.g. save answers, start a guest session). */
export function GoogleButton({ next = "/today", before, label = "Continue with Google", disabled, className }: {
  next?: string; before?: () => unknown; label?: string; disabled?: boolean; className?: string;
}) {
  async function go() {
    try { await before?.(); } catch { /* still try Google */ }
    window.location.assign(`/api/auth/google?next=${encodeURIComponent(next)}`);
  }
  return (
    <button
      type="button"
      onClick={() => void go()}
      disabled={disabled}
      className={clsx(
        "inline-flex min-h-12 w-full select-none items-center justify-center gap-3 rounded-[8px] border border-line-strong bg-surface px-6 text-[15px] font-semibold text-text shadow-[0_2px_0_0_var(--line-strong)] transition active:translate-y-[2px] active:shadow-none hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 18 18" className="size-[18px]">
        <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
        <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
        <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 9 0 9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
      </svg>
      {label}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-[13px] text-muted" role="separator">
      <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
    </div>
  );
}
