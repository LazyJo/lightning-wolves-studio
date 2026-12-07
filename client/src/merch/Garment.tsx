import type { Garment as Kind } from "./products";

// A flat mockup of the piece in its colour with the artwork on it - a stand-in until Printify's mockup photos come in.
const SHAPES: Record<Kind, { body: string; extra?: string; print: [number, number, number] }> = {
  tee: {
    body: "M140 60 Q200 92 260 60 L338 96 L372 168 L318 190 L300 160 L300 392 Q200 404 100 392 L100 160 L82 190 L28 168 L62 96 Z",
    extra: "M162 66 Q200 98 238 66",
    print: [200, 172, 112],
  },
  // a stand-up pouch (Zirka's pack always has its photo; this is only the fallback shape)
  pack: { body: "M90 40 L310 40 Q322 40 322 52 L330 380 Q330 396 314 396 L86 396 Q70 396 70 380 L78 52 Q78 40 90 40 Z", print: [200, 210, 180] },
  hoodie: {
    body: "M136 74 Q150 26 200 22 Q250 26 264 74 L340 104 L376 300 L328 312 L304 180 L304 396 Q200 408 96 396 L96 180 L72 312 L24 300 L60 104 Z",
    extra: "M150 80 Q200 136 250 80 M184 112 L180 170 M216 112 L220 170 M128 296 L272 296 L256 360 L144 360 Z",
    print: [200, 196, 104],
  },
  cap: {
    body: "M70 250 Q70 110 200 104 Q330 110 330 250 Z M50 250 Q200 232 360 250 Q360 292 300 300 Q200 286 92 300 Q48 292 50 250 Z",
    extra: "M200 104 L200 250 M130 120 Q150 180 140 250 M270 120 Q250 180 260 250",
    print: [200, 186, 80],
  },
  tote: {
    body: "M80 150 L320 150 L336 400 L64 400 Z",
    extra: "M140 150 Q140 50 200 50 Q260 50 260 150 M156 150 Q156 70 200 70 Q244 70 244 150",
    print: [200, 270, 130],
  },
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), c = (v: number) => Math.max(0, Math.min(255, Math.round(v + (k > 0 ? (255 - v) * k : v * k))));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
};

// One studio light from the top left: a soft highlight across the piece, its far side falling into shade, and a grounded
// contact shadow under it (blurred, darkest right under the hem) - so it sits in the light instead of on a flat card.
export default function Garment({ kind, colour, print, logo, id, shadow = true }: { kind: Kind; colour: string; print: string; logo?: boolean; id: string; shadow?: boolean }) {
  const s = SHAPES[kind], [cx, cy, size] = s.print, light = parseInt(colour.slice(1, 3), 16) > 150;
  const line = light ? shade(colour, -0.22) : shade(colour, 0.14);
  return (
    <svg className="mr-garment" viewBox="0 0 400 440" role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(colour, light ? 0.06 : 0.16)} />
          <stop offset=".55" stopColor={colour} />
          <stop offset="1" stopColor={shade(colour, light ? -0.3 : -0.45)} />
        </linearGradient>
        <radialGradient id={`k-${id}`} cx=".28" cy=".18" r=".75">
          <stop offset="0" stopColor="#fff" stopOpacity={light ? 0.35 : 0.16} />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`b-${id}`}><path d={s.body} /></clipPath>
        <clipPath id={`c-${id}`}>
          <rect x={cx - size / 2} y={cy - size / 2} width={size} height={size} rx={logo ? 0 : 3} />
        </clipPath>
        <filter id={`s-${id}`} x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="9" /></filter>
      </defs>
      {shadow && <>
        <ellipse cx="214" cy="420" rx="150" ry="13" fill="rgba(0,0,0,.55)" filter={`url(#s-${id})`} />
        <ellipse cx="208" cy="418" rx="96" ry="6" fill="rgba(0,0,0,.6)" filter={`url(#s-${id})`} />
      </>}
      <path d={s.body} fill={`url(#g-${id})`} />
      <g clipPath={`url(#b-${id})`}>
        {s.extra && <path d={s.extra} fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round" opacity=".8" />}
        <image href={print} x={cx - size / 2} y={cy - size / 2} width={size} height={size} preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#c-${id})`} opacity={logo ? 0.95 : 0.9} style={logo && light ? { filter: "brightness(.25)" } : undefined} />
        <rect x="0" y="0" width="400" height="440" fill={`url(#k-${id})`} />
      </g>
      <path d={s.body} fill="none" stroke={line} strokeWidth="1.4" strokeLinejoin="round" opacity=".7" />
    </svg>
  );
}
