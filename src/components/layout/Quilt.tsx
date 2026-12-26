"use client";

import clsx from "clsx";
import { m } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { outline } from "@/content/outline";
import { cloth } from "./cloth";

type C = keyof typeof cloth;
type Motif = (a: string, b: string, c: string) => ReactNode;

const HEART = "M50 82 C20 61 14 45 20 33 C27 19 43 21 50 34 C57 21 73 19 80 33 C86 45 80 61 50 82Z";
const around = (n: number, f: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(360 / n) * i} 50 50)`}>{f(i)}</g>);

/** Each motif is one appliqué shape cut from up to three cloths. */
const motifs = {
  heart: (a, b) => <><path d={HEART} fill={a} /><path d="M52 46 l17 4 -4 17 -17 -4Z" fill={b} /></>,
  sun: (a, b) => <>{around(12, () => <path d="M44 20 L50 6 L56 20Z" fill={a} />)}<circle cx="50" cy="50" r="25" fill={a} /><circle cx="50" cy="50" r="13" fill={b} /></>,
  wave: (a, b, c) => <><path d="M0 44 q12.5 -22 25 0 t25 0 t25 0 t25 0 V100 H0Z" fill={a} /><path d="M0 62 q12.5 -18 25 0 t25 0 t25 0 t25 0 V100 H0Z" fill={b} /><path d="M0 81 q12.5 -16 25 0 t25 0 t25 0 t25 0 V100 H0Z" fill={c} /></>,
  eye: (a, b, c) => <><path d="M8 50 Q50 8 92 50 Q50 92 8 50Z" fill={a} /><circle cx="50" cy="50" r="19" fill={b} /><circle cx="50" cy="50" r="8" fill={c} /></>,
  envelope: (a, b, c) => <><rect x="13" y="26" width="74" height="50" rx="4" fill={a} /><path d="M13 30 L50 58 L87 30 V26 H13Z" fill={b} /><path d="M50 66 c-9 -6 -10 -11 -8 -14 c2 -4 6 -3 8 1 c2 -4 6 -5 8 -1 c2 3 1 8 -8 14Z" fill={c} /></>,
  phone: (a, b, c) => <><rect x="29" y="11" width="42" height="78" rx="9" fill={a} /><rect x="35" y="20" width="30" height="55" rx="3" fill={b} /><path d="M56 34 a15 15 0 1 0 3 24 a13 13 0 0 1 -3 -24Z" fill={c} /></>,
  flower: (a, b, c) => <><path d="M47 52 h6 v40 h-6Z" fill={c} /><path d="M52 84 q22 0 24 -18 q-20 -2 -24 18Z" fill={c} /><g transform="translate(0 -11)">{around(6, () => <ellipse cx="50" cy="32" rx="10.5" ry="15" fill={a} />)}<circle cx="50" cy="50" r="9" fill={b} /></g></>,
  loop: (a, b, c) => <><circle cx="50" cy="50" r="40" fill={a} /><circle cx="50" cy="50" r="29" fill={b} /><circle cx="50" cy="50" r="18" fill={a} /><circle cx="50" cy="50" r="8" fill={c} /></>,
  orange: (a, b) => <>{around(4, () => <path d="M50 50 Q28 26 12 12 Q36 20 50 50Z M50 50 Q26 28 12 12 Q20 36 50 50Z" fill={a} />)}<circle cx="50" cy="50" r="7" fill={b} /><path d="M50 8 l6 8 -6 8 -6 -8Z M50 76 l6 8 -6 8 -6 -8Z M8 50 l8 -6 8 6 -8 6Z M76 50 l8 -6 8 6 -8 6Z" fill={b} /></>,
  cup: (a, b, c) => <><path d="M20 40 h50 v22 a20 20 0 0 1 -20 20 h-10 a20 20 0 0 1 -20 -20Z" fill={a} /><path d="M70 45 h5 a11 11 0 0 1 0 24 h-7 v-8 h6 a4 4 0 0 0 0 -8 h-4Z" fill={a} /><path d={HEART} transform="translate(27 41) scale(.36)" fill={b} /><path d="M32 33 q-7 -8 0 -15 M45 33 q-7 -8 0 -15 M58 33 q-7 -8 0 -15" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" /></>,
  pinwheel: (a, b) => <>{around(4, () => <><path d="M50 50 V8 L90 8Z" fill={a} /><path d="M50 50 L50 8 L30 29Z" fill={b} /></>)}</>,
  signpost: (a, b, c) => <><path d="M46 12 h8 v80 h-8Z" fill={c} /><path d="M24 20 H74 L88 31.5 L74 43 H24Z" fill={a} /><path d="M76 50 H26 L12 61.5 L26 73 H76Z" fill={b} /></>,
  door: (a, b, c) => <><path d="M24 90 V42 a26 26 0 0 1 52 0 V90Z" fill={a} /><path d="M33 90 V44 a17 17 0 0 1 34 0 V90Z" fill={b} /><circle cx="59" cy="62" r="4" fill={c} /></>,
  umbrella: (a, b, c) => <><path d="M10 52 a40 38 0 0 1 80 0Z" fill={a} /><path d="M36 52 Q38 24 50 14 Q62 24 64 52Z" fill={b} /><path d="M50 52 v28 a8 8 0 0 0 16 0" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" /></>,
  planet: (a, b, c) => <><circle cx="50" cy="50" r="25" fill={a} /><path d="M28 60 Q50 46 73 40 L75 52 Q52 58 32 68Z" fill={b} /><ellipse cx="50" cy="50" rx="44" ry="13" fill="none" stroke={c} strokeWidth="5" transform="rotate(-22 50 50)" /></>,
  star: (a, b, c) => <>{around(8, (i) => <path d="M50 50 L41 28 L50 6 L59 28Z" fill={i % 2 ? a : b} />)}<circle cx="50" cy="50" r="6" fill={c} /></>,
  house: (a, b, c) => <><path d="M10 48 L50 14 L90 48Z" fill={a} /><rect x="20" y="48" width="60" height="40" fill={b} /><rect x="43" y="60" width="16" height="28" fill={a} /><rect x="27" y="57" width="11" height="11" fill={c} /><rect x="64" y="57" width="11" height="11" fill={c} /></>,
  gingham: (a, b) => <>{[8, 36, 64].map((x) => <rect key={x} x={x} y="0" width="28" height="100" fill={a} opacity={x === 36 ? 0 : 0.55} />)}{[8, 36, 64].map((y) => <rect key={y} y={y} width="100" height="28" fill={a} opacity={y === 36 ? 0 : 0.55} />)}<path d={HEART} transform="translate(27 27) scale(.46)" fill={b} /></>,
  bubbles: (a, b, c) => <><path d="M12 18 h50 v34 h-32 l-12 12 v-12 h-6Z" fill={a} /><path d="M40 46 h48 v32 h-6 v12 l-12 -12 h-30Z" fill={b} />{[54, 64, 74].map((x) => <circle key={x} cx={x} cy="62" r="3.6" fill={c} />)}</>,
  record: (a, b, c) => <><circle cx="50" cy="50" r="40" fill={a} /><circle cx="50" cy="50" r="31" fill="none" stroke={c} strokeWidth="1.6" /><circle cx="50" cy="50" r="24" fill="none" stroke={c} strokeWidth="1.6" /><circle cx="50" cy="50" r="15" fill={b} /><circle cx="50" cy="50" r="4" fill={a} /></>,
  plant: (a, b, c) => <><path d="M30 62 h40 l-6 28 h-28Z" fill={a} /><path d="M50 62 Q46 30 24 20 Q22 48 50 62Z" fill={b} /><path d="M50 62 Q54 26 78 16 Q80 46 50 62Z" fill={c} /></>,
  cloud: (a, b, c) => <><circle cx="68" cy="34" r="19" fill={b} /><path d="M24 66 a15 15 0 0 1 2 -30 a21 21 0 0 1 39 3 a14 14 0 0 1 10 27Z" fill={a} /><path d="M32 74 l-5 12 M50 74 l-5 12 M68 74 l-5 12" stroke={c} strokeWidth="5" strokeLinecap="round" /></>,
  photo: (a, b, c) => <g transform="rotate(-7 50 50)"><rect x="19" y="13" width="62" height="74" fill={a} /><rect x="26" y="20" width="48" height="46" fill={b} /><path d="M26 66 L44 42 L56 56 L63 48 L74 66Z" fill={c} /><circle cx="62" cy="32" r="6" fill={a} /></g>,
  bike: (a, b, c) => <><circle cx="26" cy="62" r="17" fill="none" stroke={a} strokeWidth="6" /><circle cx="74" cy="62" r="17" fill="none" stroke={a} strokeWidth="6" /><path d="M26 62 L40 36 H64 L48 62 H26 M64 36 L74 62 M40 36 L48 62" stroke={b} strokeWidth="5" fill="none" strokeLinejoin="round" /><path d="M32 33 h14 M62 38 v-12 h11" stroke={c} strokeWidth="6" strokeLinecap="round" fill="none" /></>,
  moon: (a, b) => <><path d="M64 14 a38 38 0 1 0 22 52 a32 32 0 0 1 -22 -52Z" fill={a} />{[[74, 26], [84, 44], [62, 42]].map(([x, y]) => <path key={x} d={`M${x} ${y - 7} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z`} fill={b} />)}</>,
  balloon: (a, b, c) => <><path d="M50 10 a27 29 0 0 1 27 29 q0 18 -27 33 q-27 -15 -27 -33 a27 29 0 0 1 27 -29Z" fill={a} /><path d="M50 10 q13 10 13 29 q0 20 -13 33 q-13 -13 -13 -33 q0 -19 13 -29Z" fill={b} /><rect x="42" y="78" width="16" height="12" rx="2" fill={c} /></>,
  kit: (a, b, c) => <><path d="M38 28 v-8 h24 v8" stroke={b} strokeWidth="6" fill="none" /><rect x="14" y="28" width="72" height="56" rx="7" fill={a} /><path d="M44 40 h12 v10 h10 v12 h-10 v10 h-12 v-10 h-10 v-12 h10Z" fill={c} /></>,
  mountain: (a, b, c) => <><circle cx="70" cy="28" r="13" fill={c} /><path d="M2 88 L36 28 L70 88Z" fill={a} /><path d="M40 88 L68 46 L98 88Z" fill={b} /><path d="M36 28 L25 47 L33 44 L38 51 L47 47Z" fill={c} /></>,
  boat: (a, b, c) => <><path d="M47 14 V60 H18Z" fill={a} /><path d="M53 24 V60 H78Z" fill={b} /><path d="M12 65 H88 L76 84 H26Z" fill={c} /></>,
} satisfies Record<string, Motif>;

/** One block per day: background cloth, motif, then the motif's cloths. The picture hints at the day's theme. */
const blocks: [C, keyof typeof motifs, C, C, C][] = [
  ["pink", "heart", "tomato", "yellow", "ink"],
  ["cobalt", "loop", "sky", "tomato", "yellow"],
  ["yellow", "wave", "sky", "cobalt", "ink"],
  ["green", "eye", "milk", "yellow", "ink"],
  ["sky", "envelope", "milk", "pink", "tomato"],
  ["lilac", "phone", "ink", "cobalt", "yellow"],
  ["milk", "flower", "tomato", "yellow", "green"],
  ["tomato", "orange", "yellow", "milk", "ink"],
  ["ink", "moon", "yellow", "pink", "milk"],
  ["yellow", "cup", "tomato", "milk", "cobalt"],
  ["sky", "umbrella", "tomato", "pink", "ink"],
  ["pink", "signpost", "cobalt", "yellow", "green"],
  ["cobalt", "door", "pink", "yellow", "ink"],
  ["milk", "kit", "green", "ink", "pink"],
  ["ink", "planet", "tomato", "yellow", "lilac"],
  ["tomato", "star", "yellow", "pink", "ink"],
  ["sky", "house", "tomato", "milk", "yellow"],
  ["milk", "gingham", "pink", "tomato", "ink"],
  ["green", "bubbles", "yellow", "pink", "ink"],
  ["lilac", "record", "ink", "tomato", "lilac"],
  ["yellow", "plant", "cobalt", "green", "tomato"],
  ["cobalt", "heart", "pink", "tomato", "ink"],
  ["pink", "cloud", "milk", "yellow", "cobalt"],
  ["green", "photo", "milk", "sky", "tomato"],
  ["sky", "bike", "ink", "tomato", "yellow"],
  ["tomato", "balloon", "yellow", "pink", "ink"],
  ["lilac", "boat", "milk", "yellow", "tomato"],
  ["ink", "pinwheel", "sky", "tomato", "yellow"],
  ["yellow", "mountain", "green", "cobalt", "tomato"],
  ["pink", "sun", "yellow", "tomato", "ink"],
];

/** A finished cloth block for a day of the journey. */
export function Patch({ day, className, stitched = true }: { day: number; className?: string; stitched?: boolean }) {
  const [bg, motif, a, b, c] = blocks[(day - 1) % blocks.length];
  const light = bg === "milk" || bg === "yellow" || bg === "pink" || bg === "sky" || bg === "lilac";
  return (
    <svg viewBox="0 0 100 100" className={clsx("block", className)} aria-hidden>
      <rect width="100" height="100" fill={cloth[bg]} />
      {(motifs[motif] as Motif)(cloth[a], cloth[b], cloth[c])}
      {stitched && <rect x="4" y="4" width="92" height="92" fill="none" stroke={light ? cloth.ink : cloth.milk} strokeOpacity={light ? 0.45 : 0.7} strokeWidth="1.5" strokeDasharray="5 3.6" strokeLinecap="round" />}
    </svg>
  );
}

/** Background cloth of a day's block, for matching surfaces. */
export const patchCloth = (day: number) => cloth[blocks[(day - 1) % blocks.length][0]];

/** The whole journey as a quilt: one block sewn on for every finished day. */
export function Quilt({ done, current, hrefFor, className, animate = true }: {
  done: number[];
  current?: number;
  hrefFor?: (day: number) => string | undefined;
  className?: string;
  animate?: boolean;
}) {
  const sewn = new Set(done);
  return (
    <div className={clsx("quilt grid grid-cols-5 overflow-hidden rounded-[18px]", className)} role="group" aria-label={`Your quilt: ${done.length} of ${outline.length} patches sewn`}>
      {outline.map(({ day, title }) => {
        const isDone = sewn.has(day);
        const isCur = day === current && !isDone;
        const inner = isDone ? (
          <m.div initial={animate ? { scale: 1.5, rotate: day % 2 ? 9 : -9, opacity: 0 } : false} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20, delay: Math.min(done.indexOf(day), 24) * 0.045 }}>
            <Patch day={day} />
          </m.div>
        ) : (
          <span className={clsx("quilt-empty grid aspect-square place-items-center font-display text-[1.15rem]", isCur && "is-current")}>{day}</span>
        );
        const href = hrefFor?.(day);
        return href ? (
          <Link key={day} href={href} aria-label={`Day ${day}: ${title}${isDone ? ", done" : isCur ? ", up next" : ""}`} className="relative block transition-transform focus-visible:z-10 active:scale-95">{inner}</Link>
        ) : (
          <div key={day} aria-hidden>{inner}</div>
        );
      })}
    </div>
  );
}
