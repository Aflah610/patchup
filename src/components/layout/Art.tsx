/** Hand-built SVG illustrations (no external assets). Palette: moss, sage, marigold, terracotta on paper. */

function Leaf({ d, fill, vein = true }: { d: string; fill: string; vein?: boolean }) {
  return (
    <g>
      <path d={d} fill={fill} />
      {vein && <path d={d} fill="none" stroke="rgb(31 42 23 / .18)" strokeWidth="1" />}
    </g>
  );
}

/** A mended sprig: leaves growing out of a stitched patch, under a low sun. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 420" className={className} role="img" aria-label="Leaves growing from a stitched patch under a low sun">
      {/* sun */}
      <circle cx="250" cy="110" r="64" fill="var(--marigold)" />
      {[...Array(24)].map((_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <line key={i} x1={250 + Math.cos(a) * 74} y1={110 + Math.sin(a) * 74} x2={250 + Math.cos(a) * 86} y2={110 + Math.sin(a) * 86} stroke="var(--champagne)" strokeWidth="2" strokeLinecap="round" />;
      })}
      {/* stems */}
      <g style={{ transformOrigin: "180px 360px", animation: "sway 9s ease-in-out infinite" }}>
        <path d="M180 360 C176 300 150 240 112 186" stroke="var(--moss)" strokeWidth="3" fill="none" />
        <path d="M180 360 C186 290 214 230 262 196" stroke="var(--moss)" strokeWidth="3" fill="none" />
        <path d="M180 360 C180 280 184 200 178 120" stroke="var(--moss)" strokeWidth="3" fill="none" />
        <Leaf d="M112 186 C86 170 70 136 76 104 C104 118 122 150 112 186Z" fill="var(--sage)" />
        <Leaf d="M140 232 C110 236 84 222 70 200 C100 192 128 204 140 232Z" fill="var(--moss)" />
        <Leaf d="M262 196 C290 186 312 160 314 130 C284 138 262 164 262 196Z" fill="var(--sage)" />
        <Leaf d="M224 244 C254 250 282 240 298 220 C270 210 240 220 224 244Z" fill="var(--moss)" />
        <Leaf d="M178 120 C164 96 166 66 180 44 C194 66 194 96 178 120Z" fill="var(--moss)" />
        <Leaf d="M181 200 C160 188 150 166 152 146 C172 156 184 176 181 200Z" fill="var(--sage)" />
        {/* terracotta bloom */}
        {[0, 60, 120, 180, 240, 300].map((r) => (
          <ellipse key={r} cx="112" cy="172" rx="7" ry="15" fill="var(--rose)" transform={`rotate(${r} 112 186) translate(0 0)`} opacity=".92" />
        ))}
        <circle cx="112" cy="186" r="6" fill="var(--marigold)" />
      </g>
      {/* the patch */}
      <rect x="110" y="336" width="140" height="64" fill="var(--surface)" stroke="var(--forest)" strokeWidth="1.5" transform="rotate(-3 180 368)" />
      <rect x="120" y="345" width="120" height="46" fill="none" stroke="var(--rose)" strokeWidth="1.6" strokeDasharray="6 5" transform="rotate(-3 180 368)" />
      {[132, 156, 180, 204, 228].map((x) => (
        <path key={x} d={`M${x} 330 l6 12`} stroke="var(--forest)" strokeWidth="1.6" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/** Small mark: a stitched square patch with a sun in the corner. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="2" y="2" width="28" height="28" rx="4" fill="var(--moss)" />
      <rect x="7" y="7" width="18" height="18" fill="none" stroke="#fbf8f1" strokeWidth="1.6" strokeDasharray="3 2.4" />
      <circle cx="23.5" cy="8.5" r="3.2" fill="var(--marigold)" />
    </svg>
  );
}

/** A thin botanical sprig used as a section ornament. */
export function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 40" className={className} aria-hidden>
      <path d="M4 30 C40 24 80 22 116 10" stroke="var(--moss)" strokeWidth="1.5" fill="none" />
      {[20, 42, 64, 86].map((x, i) => (
        <g key={x}>
          <path d={`M${x} ${28 - i * 3} c4 -10 12 -14 18 -14 c-2 8 -8 14 -18 14Z`} fill="var(--sage)" />
          <path d={`M${x + 4} ${29 - i * 3} c6 6 14 8 20 6 c-6 -6 -12 -8 -20 -6Z`} fill="var(--moss)" />
        </g>
      ))}
    </svg>
  );
}
