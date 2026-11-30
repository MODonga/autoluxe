import { useId } from "react";

/** Stylised side-view car illustration, tinted with the car's real paint colour. No external images needed. */
const BODY: Record<string, { d: string; win: string; wheels: [number, number] }> = {
  sedan: { d: "M20 112 L30 92 Q40 84 78 80 L128 56 Q150 44 190 44 L252 44 Q282 46 300 70 L336 80 Q374 86 380 106 L382 118 L20 118 Z", win: "M134 62 L186 50 L246 50 Q268 52 284 72 L134 72 Z", wheels: [96, 306] },
  suv: { d: "M18 112 L24 84 Q30 74 64 70 L110 44 Q130 34 170 34 L296 34 Q326 36 340 62 L368 72 Q384 80 384 104 L384 118 L18 118 Z", win: "M118 52 L168 40 L292 40 Q314 42 326 64 L118 64 Z", wheels: [92, 312] },
  coupe: { d: "M18 112 L34 94 Q44 88 84 84 L150 54 Q172 44 206 44 L250 46 Q290 52 312 76 L360 84 Q384 92 384 108 L384 118 L18 118 Z", win: "M158 60 L204 50 L248 52 Q272 58 290 76 L158 76 Z", wheels: [96, 308] },
  hatchback: { d: "M22 112 L30 90 Q38 82 74 78 L120 50 Q142 40 180 40 L266 40 Q300 44 312 70 L350 78 Q372 84 374 104 L374 118 L22 118 Z", win: "M128 58 L178 46 L262 46 Q284 50 296 70 L128 70 Z", wheels: [94, 298] },
  convertible: { d: "M18 112 L32 94 Q44 88 84 84 L158 72 Q176 64 200 72 L232 74 Q262 70 300 78 L356 84 Q384 92 384 108 L384 118 L18 118 Z", win: "M166 72 L196 70 L206 78 L166 80 Z", wheels: [96, 308] },
  truck: { d: "M16 112 L22 78 Q28 70 60 68 L118 66 L142 40 Q156 30 190 30 L240 30 Q262 34 268 54 L270 66 L368 66 Q386 68 386 88 L386 118 L16 118 Z", win: "M150 46 L190 38 L240 38 Q252 40 256 54 L150 58 Z", wheels: [92, 312] },
  wagon: { d: "M18 112 L28 90 Q36 82 72 78 L124 52 Q146 42 184 42 L300 42 Q336 44 350 70 L372 80 Q384 88 384 106 L384 118 L18 118 Z", win: "M132 60 L182 48 L296 48 Q320 50 332 72 L132 72 Z", wheels: [96, 316] },
  van: { d: "M16 112 L22 70 Q28 52 62 46 L140 34 Q160 30 190 30 L340 30 Q372 34 382 66 L386 118 L16 118 Z", win: "M30 66 L64 52 L120 44 L120 70 L30 76 Z M134 42 L224 40 L224 70 L134 70 Z M236 40 L330 40 Q348 44 356 64 L236 70 Z", wheels: [88, 316] },
};

export function CarArt({ body, color, className = "" }: { body: string; color: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const b = BODY[body] ?? BODY.sedan;
  return (
    <svg viewBox="0 0 400 150" className={className} role="img" aria-label={`${body} illustration`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".38" />
        </linearGradient>
        <radialGradient id={`s${id}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="126" rx="186" ry="9" fill={`url(#s${id})`} />
      <path d={b.d} fill={color} stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.2" />
      <path d={b.d} fill={`url(#g${id})`} />
      <path d={b.win} fill="#0d1118" opacity=".88" />
      <path d={b.win} fill="#9fb4d4" opacity=".18" />
      {b.wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy="112" r="21" fill="#0a0a0c" />
          <circle cx={x} cy="112" r="13" fill="#2a2d36" />
          <circle cx={x} cy="112" r="5" fill="#8e94a3" />
        </g>
      ))}
      <rect x="372" y="94" width="10" height="5" rx="2" fill="#fff6c8" opacity=".9" />
      <rect x="18" y="94" width="8" height="5" rx="2" fill="#ff4a4a" opacity=".9" />
    </svg>
  );
}
