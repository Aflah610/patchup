/** Hand-built SVG illustrations (no external assets). */

export function HeroArt({ className }: { className?: string }) {
  const stars: [number, number, number][] = [
    [62, 70, 2.6], [128, 42, 2], [196, 84, 3.2], [250, 40, 1.8], [292, 110, 2.4], [150, 128, 1.6], [228, 160, 2.2], [92, 150, 1.4],
  ];
  return (
    <svg viewBox="0 0 340 300" className={className} role="img" aria-label="A constellation above a small growing garden">
      <defs>
        <radialGradient id="moon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--champagne)" stopOpacity=".95" />
          <stop offset="100%" stopColor="var(--champagne)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--sage)" stopOpacity=".55" />
          <stop offset="100%" stopColor="var(--sage)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="278" cy="58" r="44" fill="url(#moon)" opacity=".35" />
      <circle cx="278" cy="58" r="15" fill="var(--champagne)" opacity=".9" />
      <path d="M62 70 128 42 196 84 250 40M196 84 292 110M196 84 150 128 92 150M150 128 228 160 292 110" stroke="var(--lavender)" strokeOpacity=".45" strokeWidth="1.2" fill="none" strokeDasharray="2 4" />
      {stars.map(([x, y, r], i) => (
        <g key={i} style={{ animation: `twinkle ${3 + (i % 3)}s ease-in-out ${i * 0.4}s infinite` }}>
          <circle cx={x} cy={y} r={r * 3} fill="var(--lavender)" opacity=".12" />
          <circle cx={x} cy={y} r={r} fill="var(--text)" />
        </g>
      ))}
      <path d="M0 250 C70 214 130 226 180 240 S290 222 340 236 V300 H0Z" fill="url(#hill)" />
      {[
        [96, 236, "var(--rose)"],
        [140, 230, "var(--lavender)"],
        [188, 238, "var(--champagne)"],
        [232, 232, "var(--rose)"],
      ].map(([x, y, c], i) => (
        <g key={i} style={{ transformOrigin: `${x}px ${Number(y) + 30}px`, animation: `sway ${5 + i}s ease-in-out infinite` }}>
          <path d={`M${x} ${Number(y) + 30} C${Number(x) - 2} ${Number(y) + 18} ${Number(x) + 2} ${Number(y) + 10} ${x} ${y}`} stroke="var(--sage)" strokeWidth="2" fill="none" />
          <ellipse cx={Number(x) - 6} cy={Number(y) + 16} rx="6" ry="3" fill="var(--sage)" opacity=".8" transform={`rotate(-30 ${Number(x) - 6} ${Number(y) + 16})`} />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={x} cy={Number(y) - 5} rx="3.2" ry="6" fill={String(c)} opacity=".92" transform={`rotate(${a} ${x} ${y})`} />
          ))}
          <circle cx={x} cy={y} r="2.6" fill="var(--champagne)" />
        </g>
      ))}
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="15" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <path d="M10 17.5c0-3.5 2.6-6 6-6s6 2.5 6 6" stroke="var(--lavender)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M13 21h6" stroke="var(--rose)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="22.5" cy="9.5" r="1.6" fill="var(--champagne)" />
    </svg>
  );
}
