import Link from "next/link";
import { crisisResources, safetyNote } from "@/content/support";
import { IconPhone } from "@/components/ui/icons";

/** Always-available crisis resources. Contains no tracking and needs no network. */
export function CrisisCard({ compact }: { compact?: boolean }) {
  const list = compact ? crisisResources.slice(0, 2) : crisisResources;
  return (
    <section aria-labelledby="crisis-h" className="rounded-[var(--radius-card)] border border-rose/30 bg-rose/[0.06] p-5">
      <h2 id="crisis-h" className="flex items-center gap-2 text-[15px] font-bold">
        <IconPhone size={18} /> If you&apos;re in crisis or feel unsafe
      </h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{safetyNote}</p>
      <ul className="mt-4 space-y-3">
        {list.map((r) => (
          <li key={r.id}>
            <p className="text-[14.5px] font-semibold">{r.name}</p>
            <p className="text-[13px] text-muted">{r.detail}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {r.actions.map((a) => (
                <a key={a.href} href={a.href} className="inline-flex min-h-11 items-center rounded-full bg-rose/15 px-4 text-[14px] font-semibold text-rose">
                  {a.label}
                </a>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {compact && <Link href="/safety" className="mt-4 inline-block text-[13.5px] font-semibold underline underline-offset-4">More support options</Link>}
    </section>
  );
}
