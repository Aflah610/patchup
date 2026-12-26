import { cloth } from "./cloth";

const HEART = "M100 176 C34 131 14 96 24 62 C35 26 80 24 100 60 C120 24 165 26 176 62 C186 96 166 131 100 176Z";

export type PipMood = "smile" | "tender" | "asleep";

/** Pip: a heart that has been mended with an odd piece of cloth. The Patchup character. */
export function Pip({ mood = "smile", className, label }: { mood?: PipMood; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <path d={HEART} fill={cloth.tomato} />
      <path d="M24 62 C14 96 34 131 100 176 C60 138 38 104 47 48 C36 48 28 50 24 62Z" fill="#cf2f1c" />
      {/* the mend */}
      <g transform="rotate(11 140 72)">
        <path d="M117 47 H166 V95 H117Z" fill={cloth.yellow} />
        <path d="M117 59 h49 M117 83 h49 M129 47 v48 M153 47 v48" stroke="#f09a00" strokeWidth="5" opacity=".55" />
        <path d="M112 54 h10 M112 70 h10 M112 86 h10 M124 42 v10 M140 42 v10 M156 42 v10 M124 90 v10 M140 90 v10 M156 90 v10 M161 54 h10 M161 70 h10 M161 86 h10" stroke={cloth.ink} strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <g fill="none" stroke={cloth.ink} strokeWidth="5.5" strokeLinecap="round">
        {mood === "smile" && <><path d="M66 92 v7 M102 97 v7" strokeWidth="9" /><path d="M71 117 q13 13 27 2" /></>}
        {mood === "tender" && <><path d="M66 93 v7 M102 98 v7" strokeWidth="9" /><path d="M76 123 q8 -6 16 0" /></>}
        {mood === "asleep" && <><path d="M58 95 q8 8 16 0 M94 100 q8 8 16 0" /><path d="M78 120 q6 5 12 0" /></>}
      </g>
      <ellipse cx="54" cy="112" rx="8" ry="5" fill={cloth.pink} />
      <ellipse cx="112" cy="118" rx="8" ry="5" fill={cloth.pink} />
    </svg>
  );
}

/** Pip on a hill of cloth, for the landing page and the first onboarding screen. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 380" className={className} role="img" aria-label="A mended heart, patched with yellow cloth, resting on a patchwork hill">
      <circle cx="312" cy="92" r="56" fill={cloth.yellow} />
      <path d="M0 262 Q110 188 220 236 T400 214 V380 H0Z" fill={cloth.sky} />
      <path d="M0 300 Q120 228 236 276 T400 262 V380 H0Z" fill={cloth.cobalt} />
      <path d="M0 338 Q130 276 250 316 T400 308 V380 H0Z" fill={cloth.green} />
      <g fill="none" stroke={cloth.milk} strokeWidth="2.6" strokeDasharray="9 7" strokeLinecap="round">
        <path d="M0 272 Q110 198 220 246 T400 224" />
        <path d="M0 310 Q120 238 236 286 T400 272" />
        <path d="M0 348 Q130 286 250 326 T400 318" />
      </g>
      <svg x="62" y="38" width="250" height="250" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
        <g className="pip-breathe"><Pip /></g>
      </svg>
      {[[42, 306, cloth.pink], [348, 292, cloth.tomato], [310, 330, cloth.yellow]].map(([x, y, c]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-2 0 h4 v34 h-4Z" fill={cloth.ink} />
          {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-9" rx="7" ry="10" fill={c as string} transform={`rotate(${r})`} />)}
          <circle r="5" fill={cloth.milk} />
        </g>
      ))}
    </svg>
  );
}

/** Small mark: the patched heart without its face. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <path d={HEART} fill={cloth.tomato} />
      <g transform="rotate(11 134 78)">
        <path d="M104 48 H166 V108 H104Z" fill={cloth.yellow} />
        <path d="M97 62 h15 M97 94 h15 M119 41 v15 M151 41 v15 M119 100 v15 M151 100 v15 M158 62 h15 M158 94 h15" stroke={cloth.ink} strokeWidth="7" strokeLinecap="round" />
      </g>
    </svg>
  );
}
